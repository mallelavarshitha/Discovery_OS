import os
import sys
import django

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'discoveryos.settings')
django.setup()

from projects.models import Project
from knowledge.graph_service import build_knowledge_graph

print("Testing build_knowledge_graph...")

# 1. Global graph
global_graph = build_knowledge_graph()
print(f"Global graph generated: {len(global_graph['nodes'])} nodes, {len(global_graph['edges'])} edges")
print(f"Metrics: {global_graph['metrics']}")

# 2. Project specific graph
first_proj = Project.objects.first()
if first_proj:
    proj_graph = build_knowledge_graph(project=first_proj)
    print(f"Project '{first_proj.title}' graph: {len(proj_graph['nodes'])} nodes, {len(proj_graph['edges'])} edges")
    print(f"Categories: {proj_graph['categories']}")
else:
    print("No project found to test single project graph.")

print("\nBackend graph service test passed successfully!")
