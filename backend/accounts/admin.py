from django import forms
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin, GroupAdmin as BaseGroupAdmin
from django.contrib.auth.models import User, Group, Permission
from django.utils.safestring import mark_safe
from django.utils.html import format_html
from .models import UserProfile, LoginAuditLog


class CategorizedPermissionsWidget(forms.Widget):
    """
    Clean, grouped permission matrix widget with search filter,
    category tabs, category select/clear toggles, and quick presets.
    """
    def render(self, name, value, attrs=None, renderer=None):
        selected_ids = set()
        if value:
            if hasattr(value, '__iter__'):
                for v in value:
                    selected_ids.add(str(v.pk if hasattr(v, 'pk') else v))
            else:
                selected_ids.add(str(value))

        all_perms = list(Permission.objects.all().select_related('content_type').order_by(
            'content_type__app_label', 'content_type__model', 'name'
        ))

        # Categorization mapping
        CATEGORY_CONFIG = [
            {
                'id': 'cat_projects',
                'name': 'Projects & Scientific Workflow',
                'desc': 'Stage transitions, dossier exports, project sharing, and telemetry',
                'models': ['project', 'projectstagehistory', 'workflowstage', 'agentactivityevent', 'projectfeedback'],
            },
            {
                'id': 'cat_knowledge',
                'name': 'Knowledge & Literature Ingestion',
                'desc': 'Automated paper and patent collection, vector stores, and knowledge mapping',
                'models': ['knowledgeitem'],
            },
            {
                'id': 'cat_gaps',
                'name': 'Research Gap Reasoning',
                'desc': 'Whitespace identification, contradiction detection, and gap resolution',
                'models': ['researchgap'],
            },
            {
                'id': 'cat_hypotheses',
                'name': 'Hypothesis Formulation',
                'desc': 'Bayesian proposition synthesis, selection, and testability scoring',
                'models': ['hypothesis'],
            },
            {
                'id': 'cat_experiments',
                'name': 'Experiment Design & Protocols',
                'desc': 'Assay protocols, parameter sweeps, and wet-lab export',
                'models': ['experimentdesign'],
            },
            {
                'id': 'cat_patents',
                'name': 'Prior-Art Patent Intelligence',
                'desc': 'Prior-art checks, overlap adjudication, and novelty certificates',
                'models': ['patentcheck'],
            },
            {
                'id': 'cat_groups',
                'name': 'Research Groups & Collaboration',
                'desc': 'Workspace administration, member invitations, and role management',
                'models': ['researchgroup', 'groupmembership'],
            },
            {
                'id': 'cat_security',
                'name': 'Accounts & Security Policies',
                'desc': 'User profiles, lockout management, and login audit trails',
                'models': ['userprofile', 'loginauditlog'],
            },
            {
                'id': 'cat_backups',
                'name': 'System & Database Backups',
                'desc': 'Snapshot creation, JSON dumps, restore operations, and API health monitoring',
                'models': ['databasebackup', 'tasklog', 'externalapihealthlog'],
            },
            {
                'id': 'cat_admin',
                'name': 'Core Authentication & System',
                'desc': 'User accounts, group assignments, session management, and admin logs',
                'models': ['user', 'group', 'permission', 'logentry', 'session', 'contenttype', 'blacklistedtoken', 'outstandingtoken'],
            },
        ]

        # Group permissions into categories
        categorized = []
        assigned_perm_ids = set()

        for cat in CATEGORY_CONFIG:
            cat_perms = [
                p for p in all_perms
                if p.content_type.model.lower() in cat['models']
            ]
            for p in cat_perms:
                assigned_perm_ids.add(p.id)

            if cat_perms:
                categorized.append({
                    **cat,
                    'permissions': cat_perms,
                })

        # Any leftover permissions
        leftovers = [p for p in all_perms if p.id not in assigned_perm_ids]
        if leftovers:
            categorized.append({
                'id': 'cat_other',
                'name': 'Additional Permissions',
                'desc': 'Other system permissions',
                'permissions': leftovers,
            })

        html = []
        html.append(f'''
        <div id="discovery-perm-selector" style="font-family: inherit; margin: 8px 0 24px 0; width: 100%; max-width: 1100px;">
            <!-- Top Controls & Quick Presets -->
            <div style="background: #F0EAE0; border: 1px solid #E5DDD0; border-radius: 12px; padding: 14px 18px; margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center;">
                <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
                    <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #705742; letter-spacing: 0.05em; margin-right: 4px;">Presets:</span>
                    <button type="button" onclick="window.applyPermPreset('ALL')" style="background: #7C3F00; color: #FAF7F2; border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">All Permissions</button>
                    <button type="button" onclick="window.applyPermPreset('SCIENTIFIC')" style="background: #87A96B; color: #FAF7F2; border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Scientific Modules</button>
                    <button type="button" onclick="window.applyPermPreset('VIEW_ONLY')" style="background: #E5DDD0; color: #3E2C1C; border: 1px solid #D1C7B7; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Read-Only</button>
                    <button type="button" onclick="window.applyPermPreset('NONE')" style="background: #FAF7F2; color: #B3541E; border: 1px solid #F3CDBC; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Clear All</button>
                </div>

                <div style="display: flex; align-items: center; gap: 8px;">
                    <span id="perm-selected-count-badge" style="background: #7C3F00; color: #FAF7F2; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 20px; font-family: monospace;">
                        0 selected
                    </span>
                </div>
            </div>

            <!-- Search Bar & Category Filter Pills -->
            <div style="margin-bottom: 14px; display: flex; flex-direction: column; gap: 10px;">
                <input type="text" id="perm-live-search" placeholder="Search permissions (e.g. advance, harvest, patent, hypothesis)..."
                       oninput="window.filterPermissions(this.value)"
                       style="width: 100%; box-sizing: border-box; background: #FFFFFF; border: 1px solid #D1C7B7; border-radius: 8px; padding: 10px 14px; font-size: 13px; color: #3E2C1C; outline: none;" />
                
                <div id="perm-cat-pills" style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
                    <button type="button" onclick="window.filterCategory('all', this)" class="cat-pill active" style="background: #7C3F00; color: #FAF7F2; border: 1px solid #7C3F00; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer;">All</button>
        ''')

        for cat in categorized:
            cat_id = cat['id']
            cat_name = cat['name']
            html.append(f'''
                    <button type="button" onclick="window.filterCategory('{cat_id}', this)" class="cat-pill" style="background: #FFFFFF; color: #705742; border: 1px solid #D1C7B7; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 500; cursor: pointer;">{cat_name}</button>
            ''')

        html.append('''
                </div>
            </div>

            <!-- Categories Grid / Accordion -->
            <div id="perm-categories-container" style="display: flex; flex-direction: column; gap: 14px;">
        ''')

        for cat in categorized:
            cat_id = cat['id']
            cat_name = cat['name']
            cat_desc = cat.get('desc', '')
            perms = cat['permissions']

            html.append(f'''
            <div class="perm-category-block" data-category="{cat_id}" style="background: #FFFFFF; border: 1px solid #E5DDD0; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                <!-- Category Header -->
                <div style="background: #FAF7F2; border-bottom: 1px solid #E5DDD0; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                    <div>
                        <div style="font-weight: 700; font-size: 13px; color: #3E2C1C;">{cat_name}</div>
                        <div style="font-size: 11px; color: #705742;">{cat_desc}</div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="cat-count-badge" style="font-size: 11px; font-family: monospace; color: #705742; background: #F0EAE0; padding: 2px 8px; border-radius: 4px;">
                            {len(perms)} perms
                        </span>
                        <button type="button" onclick="window.toggleCategoryPerms('{cat_id}', true)" style="background: #FFFFFF; border: 1px solid #D1C7B7; border-radius: 4px; padding: 3px 8px; font-size: 11px; font-weight: 600; color: #7C3F00; cursor: pointer;">Select all</button>
                        <button type="button" onclick="window.toggleCategoryPerms('{cat_id}', false)" style="background: #FFFFFF; border: 1px solid #D1C7B7; border-radius: 4px; padding: 3px 8px; font-size: 11px; color: #705742; cursor: pointer;">Clear</button>
                    </div>
                </div>

                <!-- Checkboxes Grid -->
                <div class="perm-items-grid" style="padding: 12px 16px; display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px 14px;">
            ''')

            for p in perms:
                p_id_str = str(p.id)
                is_checked = p_id_str in selected_ids
                codename = p.codename.lower()
                is_view = 'view' in codename
                model_name = p.content_type.model.title()

                html.append(f'''
                    <label class="perm-checkbox-item" data-perm-id="{p_id_str}" data-is-view="{'1' if is_view else '0'}" data-category="{cat_id}"
                           style="display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px; border-radius: 6px; border: 1px solid {'#87A96B' if is_checked else '#E5DDD0'}; background: {'#F6FBF3' if is_checked else '#FAF7F2'}; cursor: pointer; transition: all 0.15s ease;">
                        <input type="checkbox" name="{name}" value="{p_id_str}" {'checked' if is_checked else ''}
                               onchange="window.handlePermCheckboxChange(this)"
                               style="margin-top: 2px; width: 15px; height: 15px; accent-color: #7C3F00; cursor: pointer;" />
                        <div style="line-height: 1.35; flex: 1;">
                            <span class="perm-title" style="font-size: 12px; font-weight: 600; color: #3E2C1C; display: block;">
                                {p.name}
                            </span>
                            <span style="font-size: 10px; font-family: monospace; color: #705742;">
                                {p.content_type.app_label} | {model_name}
                            </span>
                        </div>
                    </label>
                ''')

            html.append('''
                </div>
            </div>
            ''')

        html.append('''
            </div>
        </div>

        <script>
        (function() {
            var activeCatFilter = 'all';

            function updateSelectedCount() {
                var checked = document.querySelectorAll('input[name="''' + name + '''"]:checked').length;
                var total = document.querySelectorAll('input[name="''' + name + '''"]').length;
                var badge = document.getElementById('perm-selected-count-badge');
                if (badge) {
                    badge.textContent = checked + ' of ' + total + ' selected';
                    badge.style.background = checked > 0 ? '#7C3F00' : '#8A7360';
                }
            }

            window.handlePermCheckboxChange = function(cb) {
                var label = cb.closest('.perm-checkbox-item');
                if (label) {
                    if (cb.checked) {
                        label.style.background = '#F6FBF3';
                        label.style.borderColor = '#87A96B';
                    } else {
                        label.style.background = '#FAF7F2';
                        label.style.borderColor = '#E5DDD0';
                    }
                }
                updateSelectedCount();
            };

            window.toggleCategoryPerms = function(catId, check) {
                var block = document.querySelector('.perm-category-block[data-category="' + catId + '"]');
                if (!block) return;
                var cbs = block.querySelectorAll('input[name="''' + name + '''"]');
                cbs.forEach(function(cb) {
                    cb.checked = check;
                    window.handlePermCheckboxChange(cb);
                });
            };

            window.applyPermPreset = function(presetType) {
                var cbs = document.querySelectorAll('input[name="''' + name + '''"]');
                cbs.forEach(function(cb) {
                    var label = cb.closest('.perm-checkbox-item');
                    var catId = label.getAttribute('data-category');
                    var isView = label.getAttribute('data-is-view') === '1';

                    if (presetType === 'ALL') {
                        cb.checked = true;
                    } else if (presetType === 'NONE') {
                        cb.checked = false;
                    } else if (presetType === 'VIEW_ONLY') {
                        cb.checked = isView;
                    } else if (presetType === 'SCIENTIFIC') {
                        var scientificCats = ['cat_projects', 'cat_knowledge', 'cat_gaps', 'cat_hypotheses', 'cat_experiments', 'cat_patents', 'cat_groups'];
                        cb.checked = scientificCats.indexOf(catId) !== -1;
                    }
                    window.handlePermCheckboxChange(cb);
                });
            };

            window.filterCategory = function(catId, btn) {
                activeCatFilter = catId;
                document.querySelectorAll('#perm-cat-pills .cat-pill').forEach(function(p) {
                    p.style.background = '#FFFFFF';
                    p.style.color = '#705742';
                    p.style.borderColor = '#D1C7B7';
                    p.style.fontWeight = '500';
                });
                if (btn) {
                    btn.style.background = '#7C3F00';
                    btn.style.color = '#FAF7F2';
                    btn.style.borderColor = '#7C3F00';
                    btn.style.fontWeight = '600';
                }
                applyCombinedFilter();
            };

            window.filterPermissions = function(query) {
                applyCombinedFilter();
            };

            function applyCombinedFilter() {
                var searchInput = document.getElementById('perm-live-search');
                var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
                var blocks = document.querySelectorAll('.perm-category-block');

                blocks.forEach(function(cat) {
                    var catId = cat.getAttribute('data-category');
                    var matchesCat = (activeCatFilter === 'all' || activeCatFilter === catId);

                    if (!matchesCat) {
                        cat.style.display = 'none';
                        return;
                    }

                    var items = cat.querySelectorAll('.perm-checkbox-item');
                    var visibleCount = 0;
                    items.forEach(function(item) {
                        var text = item.textContent.toLowerCase();
                        if (!q || text.indexOf(q) !== -1) {
                            item.style.display = 'flex';
                            visibleCount++;
                        } else {
                            item.style.display = 'none';
                        }
                    });

                    cat.style.display = visibleCount > 0 ? 'block' : 'none';
                });
            }

            // Initial counter sync
            setTimeout(updateSelectedCount, 100);
        })();
        </script>
        ''')

        return mark_safe('\n'.join(html))


class MembersSelectionWidget(forms.Widget):
    """
    Clean, structured member assignment list widget with live search,
    filter tabs (All / Assigned / Unassigned), full researcher profiles
    (Avatar, Full Name, @username, Email, Role, Organization), and one-click toggle.
    """
    def render(self, name, value, attrs=None, renderer=None):
        selected_ids = set()
        if value:
            if hasattr(value, '__iter__'):
                for v in value:
                    selected_ids.add(str(v.pk if hasattr(v, 'pk') else v))
            else:
                selected_ids.add(str(value))

        users = list(User.objects.all().select_related('profile').order_by('username'))
        total_count = len(users)
        selected_count = sum(1 for u in users if str(u.id) in selected_ids)
        unassigned_count = total_count - selected_count

        html = []
        html.append(f'''
        <div id="discovery-member-selector" style="font-family: inherit; margin: 4px 0 20px 0; width: 100%; max-width: 1100px;">
            <!-- Header Controls & Status -->
            <div style="background: #F0EAE0; border: 1px solid #E5DDD0; border-radius: 12px; padding: 12px 18px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #705742; letter-spacing: 0.05em;">Assign Team Members:</span>
                    <button type="button" onclick="window.toggleAllMembers(true)" style="background: #7C3F00; color: #FAF7F2; border: none; border-radius: 6px; padding: 5px 12px; font-size: 11px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Select All</button>
                    <button type="button" onclick="window.toggleAllMembers(false)" style="background: #FAF7F2; color: #B3541E; border: 1px solid #F3CDBC; border-radius: 6px; padding: 5px 12px; font-size: 11px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Clear All</button>
                </div>

                <div style="display: flex; align-items: center; gap: 8px;">
                    <span id="member-selected-count-badge" style="background: {'#7C3F00' if selected_count > 0 else '#8A7360'}; color: #FAF7F2; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 20px; font-family: monospace;">
                        {selected_count} of {total_count} members assigned
                    </span>
                </div>
            </div>

            <!-- Search Bar & Filter Tabs -->
            <div style="margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">
                <input type="text" id="member-live-search" placeholder="Search team members by name, username, email, or role..."
                       oninput="window.filterMembersList()"
                       style="width: 100%; box-sizing: border-box; background: #FFFFFF; border: 1px solid #D1C7B7; border-radius: 8px; padding: 9px 14px; font-size: 13px; color: #3E2C1C; outline: none;" />
                
                <div id="member-filter-tabs" style="display: flex; gap: 6px; align-items: center;">
                    <button type="button" onclick="window.setMemberFilter('all', this)" class="mem-tab active" style="background: #7C3F00; color: #FAF7F2; border: 1px solid #7C3F00; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer;">
                        All ({total_count})
                    </button>
                    <button type="button" onclick="window.setMemberFilter('assigned', this)" class="mem-tab" style="background: #FFFFFF; color: #705742; border: 1px solid #D1C7B7; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 500; cursor: pointer;">
                        Assigned (<span id="tab-assigned-count">{selected_count}</span>)
                    </button>
                    <button type="button" onclick="window.setMemberFilter('unassigned', this)" class="mem-tab" style="background: #FFFFFF; color: #705742; border: 1px solid #D1C7B7; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 500; cursor: pointer;">
                        Unassigned (<span id="tab-unassigned-count">{unassigned_count}</span>)
                    </button>
                </div>
            </div>

            <!-- Members List Table -->
            <div id="members-list-container" style="display: flex; flex-direction: column; gap: 8px; max-height: 480px; overflow-y: auto; padding-right: 4px;">
        ''')

        for u in users:
            u_id_str = str(u.id)
            is_checked = u_id_str in selected_ids
            profile = getattr(u, 'profile', None)
            role = profile.role if (profile and profile.role) else 'Researcher'
            org = profile.organization if (profile and profile.organization) else ''
            full_name = u.get_full_name() or u.username
            initials = (u.first_name[:1] + u.last_name[:1]).upper() if (u.first_name and u.last_name) else u.username[:2].upper()
            email = u.email or 'No email'

            html.append(f'''
                <div class="member-list-item" data-member-id="{u_id_str}" data-assigned="{'1' if is_checked else '0'}"
                     onclick="window.toggleMemberRow('{u_id_str}', event)"
                     style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 8px; border: 1px solid {'#87A96B' if is_checked else '#E5DDD0'}; background: {'#F6FBF3' if is_checked else '#FFFFFF'}; cursor: pointer; transition: all 0.15s ease; gap: 14px; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
                    
                    <!-- Left: Checkbox + Avatar + Name + Username -->
                    <div style="display: flex; align-items: center; gap: 12px; min-width: 200px; flex: 1.2;">
                        <input type="checkbox" name="{name}" value="{u_id_str}" {'checked' if is_checked else ''}
                               id="member_cb_{u_id_str}"
                               onchange="window.handleMemberCheckboxChange(this)"
                               onclick="event.stopPropagation();"
                               style="width: 16px; height: 16px; accent-color: #7C3F00; cursor: pointer; margin: 0;" />
                        <div class="member-avatar" style="width: 34px; height: 34px; border-radius: 50%; background: {'#7C3F00' if is_checked else '#F0EAE0'}; color: {'#FAF7F2' if is_checked else '#705742'}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 11px; font-family: monospace; flex-shrink: 0;">
                            {initials}
                        </div>
                        <div>
                            <div class="member-name-text" style="font-weight: 700; font-size: 13px; color: #3E2C1C; line-height: 1.3;">
                                {full_name}
                            </div>
                            <div class="member-user-text" style="font-size: 11px; color: #705742; font-family: monospace; line-height: 1.3;">
                                @{u.username}
                            </div>
                        </div>
                    </div>

                    <!-- Center: Email + Role & Organization -->
                    <div style="display: flex; flex-direction: column; gap: 3px; min-width: 180px; flex: 1.5;">
                        <div class="member-email-text" style="font-size: 12px; color: #3E2C1C;">
                            {email}
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span class="member-role-badge" style="background: #F0EAE0; color: #705742; font-size: 10.5px; font-weight: 600; padding: 2px 7px; border-radius: 4px;">
                                {role}
                            </span>
                            {f'<span class="member-org-text" style="font-size: 10.5px; color: #8A7360;">{org}</span>' if org else ''}
                        </div>
                    </div>

                    <!-- Right: Status Badge -->
                    <div style="flex-shrink: 0; text-align: right;">
                        <span class="member-status-pill" style="display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; background: {'#EAF2E4' if is_checked else '#F5F2EC'}; color: {'#4E7234' if is_checked else '#8A7360'}; border: 1px solid {'#C3D9B5' if is_checked else '#E5DDD0'};">
                            {'Assigned' if is_checked else 'Not Assigned'}
                        </span>
                    </div>
                </div>
            ''')

        html.append(f'''
            </div>
        </div>

        <script>
        (function() {{
            var activeMemberFilter = 'all';

            window.toggleMemberRow = function(memberId, event) {{
                var cb = document.getElementById('member_cb_' + memberId);
                if (cb) {{
                    cb.checked = !cb.checked;
                    window.handleMemberCheckboxChange(cb);
                }}
            }};

            window.handleMemberCheckboxChange = function(cb) {{
                var row = cb.closest('.member-list-item');
                if (row) {{
                    var avatar = row.querySelector('.member-avatar');
                    var statusPill = row.querySelector('.member-status-pill');
                    
                    row.setAttribute('data-assigned', cb.checked ? '1' : '0');

                    if (cb.checked) {{
                        row.style.background = '#F6FBF3';
                        row.style.borderColor = '#87A96B';
                        if (avatar) {{
                            avatar.style.background = '#7C3F00';
                            avatar.style.color = '#FAF7F2';
                        }}
                        if (statusPill) {{
                            statusPill.textContent = 'Assigned';
                            statusPill.style.background = '#EAF2E4';
                            statusPill.style.color = '#4E7234';
                            statusPill.style.borderColor = '#C3D9B5';
                        }}
                    }} else {{
                        row.style.background = '#FFFFFF';
                        row.style.borderColor = '#E5DDD0';
                        if (avatar) {{
                            avatar.style.background = '#F0EAE0';
                            avatar.style.color = '#705742';
                        }}
                        if (statusPill) {{
                            statusPill.textContent = 'Not Assigned';
                            statusPill.style.background = '#F5F2EC';
                            statusPill.style.color = '#8A7360';
                            statusPill.style.borderColor = '#E5DDD0';
                        }}
                    }}
                }}
                updateMemberStats();
            }};

            function updateMemberStats() {{
                var checked = document.querySelectorAll('input[name="{name}"]:checked').length;
                var total = document.querySelectorAll('input[name="{name}"]').length;
                var unassigned = total - checked;

                var badge = document.getElementById('member-selected-count-badge');
                if (badge) {{
                    badge.textContent = checked + ' of ' + total + ' members assigned';
                    badge.style.background = checked > 0 ? '#7C3F00' : '#8A7360';
                }}

                var tabAssigned = document.getElementById('tab-assigned-count');
                if (tabAssigned) tabAssigned.textContent = checked;

                var tabUnassigned = document.getElementById('tab-unassigned-count');
                if (tabUnassigned) tabUnassigned.textContent = unassigned;

                applyMemberFilters();
            }}

            window.toggleAllMembers = function(check) {{
                var cbs = document.querySelectorAll('input[name="{name}"]');
                cbs.forEach(function(cb) {{
                    cb.checked = check;
                    window.handleMemberCheckboxChange(cb);
                }});
            }};

            window.setMemberFilter = function(filterType, btn) {{
                activeMemberFilter = filterType;
                document.querySelectorAll('#member-filter-tabs .mem-tab').forEach(function(t) {{
                    t.style.background = '#FFFFFF';
                    t.style.color = '#705742';
                    t.style.borderColor = '#D1C7B7';
                    t.style.fontWeight = '500';
                }});
                if (btn) {{
                    btn.style.background = '#7C3F00';
                    btn.style.color = '#FAF7F2';
                    btn.style.borderColor = '#7C3F00';
                    btn.style.fontWeight = '600';
                }}
                applyMemberFilters();
            }};

            window.filterMembersList = function() {{
                applyMemberFilters();
            }};

            function applyMemberFilters() {{
                var searchInput = document.getElementById('member-live-search');
                var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
                var items = document.querySelectorAll('.member-list-item');

                items.forEach(function(item) {{
                    var isAssigned = item.getAttribute('data-assigned') === '1';
                    var matchesFilter = (activeMemberFilter === 'all') ||
                                        (activeMemberFilter === 'assigned' && isAssigned) ||
                                        (activeMemberFilter === 'unassigned' && !isAssigned);

                    var text = item.textContent.toLowerCase();
                    var matchesSearch = !q || (text.indexOf(q) !== -1);

                    if (matchesFilter && matchesSearch) {{
                        item.style.display = 'flex';
                    }} else {{
                        item.style.display = 'none';
                    }}
                }});
            }}

            // Initial sync
            setTimeout(updateMemberStats, 100);
        }})();
        </script>
        ''')

        return mark_safe('\n'.join(html))


class CustomGroupAdminForm(forms.ModelForm):
    name = forms.CharField(
        label="Group name",
        max_length=150,
        help_text="Required. 150 characters or fewer.",
        widget=forms.TextInput(attrs={
            'placeholder': 'e.g. Principal Investigators, Bioinformatics Team, Wet-Lab Reviewers',
            'style': 'width: 100%; max-width: 480px;'
        }),
    )
    members = forms.ModelMultipleChoiceField(
        queryset=User.objects.all().order_by('username'),
        required=False,
        label="Assign Members",
        widget=MembersSelectionWidget(),
        help_text="",
    )
    permissions = forms.ModelMultipleChoiceField(
        queryset=Permission.objects.all().select_related('content_type').order_by('content_type__app_label', 'content_type__model', 'name'),
        required=False,
        label="Assign Permissions",
        widget=CategorizedPermissionsWidget(),
        help_text="",
    )

    class Meta:
        model = Group
        fields = ('name', 'members', 'permissions')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            self.fields['members'].initial = self.instance.user_set.all()

    def save(self, commit=True):
        group = super().save(commit=commit)
        if commit:
            if 'members' in self.cleaned_data:
                group.user_set.set(self.cleaned_data['members'])
        else:
            old_save_m2m = getattr(self, 'save_m2m', None)
            def save_m2m():
                if old_save_m2m:
                    old_save_m2m()
                if 'members' in self.cleaned_data:
                    group.user_set.set(self.cleaned_data['members'])
            self.save_m2m = save_m2m
        return group


# Unregister default Group admin and register enhanced GroupAdmin
try:
    admin.site.unregister(Group)
except admin.sites.NotRegistered:
    pass


@admin.register(Group)
class GroupAdmin(BaseGroupAdmin):
    form = CustomGroupAdminForm
    list_display = ('name', 'get_members_count', 'get_permissions_count', 'actions_column')
    search_fields = ('name',)
    actions = ['delete_selected']

    def get_members_count(self, obj):
        count = obj.user_set.count()
        if count > 0:
            return format_html(
                '<span style="background: #EAF2E4; color: #6B8E4E; font-weight: 700; font-family: monospace; padding: 3px 9px; border-radius: 6px;">{} member{}</span>',
                count, 's' if count != 1 else ''
            )
        return format_html('<span style="color: #705742; font-family: monospace; font-size: 11px;">0 members</span>')
    get_members_count.short_description = 'Members'

    def get_permissions_count(self, obj):
        count = obj.permissions.count()
        if count > 0:
            return format_html(
                '<span style="background: #F5EBE1; color: #7C3F00; font-weight: 700; font-family: monospace; padding: 3px 9px; border-radius: 6px;">{} perm{}</span>',
                count, 's' if count != 1 else ''
            )
        return format_html('<span style="color: #705742; font-family: monospace; font-size: 11px;">0 permissions</span>')
    get_permissions_count.short_description = 'Assigned Permissions'

    def actions_column(self, obj):
        from django.urls import reverse
        edit_url = reverse('admin:auth_group_change', args=[obj.pk])
        delete_url = reverse('admin:auth_group_delete', args=[obj.pk])
        return format_html(
            '<div style="display: flex; gap: 6px; align-items: center;">'
            '<a class="button" href="{}" style="background: #7C3F00 !important; color: #FAF7F2 !important; padding: 4px 10px !important; font-size: 11px !important; text-decoration: none; border-radius: 5px; font-weight: 600;">Edit</a>'
            '<a class="button" href="{}" style="background: #B3541E !important; color: #FAF7F2 !important; padding: 4px 10px !important; font-size: 11px !important; text-decoration: none; border-radius: 5px; font-weight: 600;">Delete</a>'
            '</div>',
            edit_url, delete_url
        )
    actions_column.short_description = 'Actions'


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'Researcher Profile'
    fields = ('role', 'organization', 'failed_login_attempts', 'locked_until')


# Unregister default User admin and register enhanced UserAdmin with profile inline
admin.site.unregister(User)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    inlines = (UserProfileInline,)
    list_display = ('username', 'email', 'first_name', 'last_name', 'get_role', 'is_staff', 'is_active')
    list_filter = ('is_staff', 'is_superuser', 'is_active', 'groups')
    search_fields = ('username', 'first_name', 'last_name', 'email', 'profile__organization')

    def get_role(self, obj):
        return getattr(obj, 'profile', None).role if hasattr(obj, 'profile') else '-'
    get_role.short_description = 'Discipline / Role'


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'organization', 'is_account_locked', 'failed_login_attempts', 'locked_until', 'created_at')
    list_filter = ('role', 'organization', 'created_at')
    search_fields = ('user__username', 'user__email', 'organization', 'role')
    readonly_fields = ('created_at', 'updated_at')

    def is_account_locked(self, obj):
        return obj.is_locked
    is_account_locked.boolean = True
    is_account_locked.short_description = 'Locked?'


@admin.register(LoginAuditLog)
class LoginAuditLogAdmin(admin.ModelAdmin):
    list_display = ('timestamp', 'username_attempted', 'status', 'ip_address', 'failure_reason')
    list_filter = ('status', 'timestamp')
    search_fields = ('username_attempted', 'ip_address', 'failure_reason')
    readonly_fields = ('timestamp', 'user', 'username_attempted', 'ip_address', 'user_agent', 'status', 'failure_reason')
