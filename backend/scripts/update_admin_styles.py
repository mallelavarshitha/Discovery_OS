import re

file_path = r"c:\Users\varsh\OneDrive\Desktop\Discovery_OS\frontend\src\app\dashboard\admin\page.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# First check if the top-level container has text-[#3E2C1C]
content = content.replace('className="space-y-8 animate-fade-in"', 'className="space-y-8 animate-fade-in text-[#3E2C1C]"')

# Replace navy and slate background/border tokens in className strings
replacements = [
    ("bg-navy-950/90", "bg-[#FAF7F2]"),
    ("bg-navy-950/80", "bg-[#FAF7F2]"),
    ("bg-navy-950/70", "bg-[#FAF7F2]"),
    ("bg-navy-950/40", "bg-[#F0EAE0]"),
    ("bg-navy-950/30", "bg-[#FAF7F2]"),
    ("bg-navy-950/20", "bg-[#FAF7F2]"),
    ("bg-navy-950", "bg-[#FAF7F2]"),
    ("bg-navy-900/90", "bg-[#F0EAE0]"),
    ("bg-navy-900/80", "bg-[#F0EAE0]"),
    ("bg-navy-900/70", "bg-[#F0EAE0]"),
    ("bg-navy-900/60", "bg-[#F0EAE0]"),
    ("bg-navy-900/40", "bg-[#FAF7F2]"),
    ("bg-navy-900", "bg-[#F0EAE0]"),
    ("bg-navy-850/50", "bg-[#FAF7F2]"),
    ("bg-navy-850", "bg-[#F0EAE0]"),
    ("bg-navy-800", "bg-[#FAF7F2]"),
    ("hover:bg-navy-700", "hover:bg-[#E5DDD0]"),
    ("hover:bg-navy-900/40", "hover:bg-[#E5DDD0]"),
    ("border-slate-800/80", "border-[#E5DDD0]"),
    ("border-slate-800/60", "border-[#E5DDD0]"),
    ("border-slate-800/40", "border-[#E5DDD0]"),
    ("border-slate-800", "border-[#E5DDD0]"),
    ("border-slate-700/80", "border-[#E5DDD0]"),
    ("border-slate-700/60", "border-[#E5DDD0]"),
    ("border-slate-700", "border-[#E5DDD0]"),
    ("border-slate-900", "border-[#E5DDD0]"),
    ("text-slate-400", "text-[#705742]"),
    ("text-slate-500", "text-[#705742]"),
    ("text-slate-300", "text-[#3E2C1C]"),
    ("text-slate-200", "text-[#3E2C1C]"),
    ("text-slate-100", "text-[#3E2C1C]"),
    ("text-electric-400", "text-[#7C3F00]"),
    ("text-electric-300", "text-[#7C3F00]"),
    ("text-electric-500", "text-[#7C3F00]"),
    ("bg-electric-950/40", "bg-[#FAF7F2]"),
    ("bg-electric-950/20", "bg-[#FAF7F2]"),
    ("bg-electric-950", "bg-[#FAF7F2]"),
    ("bg-electric-600/20", "bg-[#FAF7F2]"),
    ("border-electric-500/30", "border-[#E5DDD0]"),
    ("border-electric-800/40", "border-[#E5DDD0]"),
    ("border-electric-800", "border-[#E5DDD0]"),
    ("text-emerald-400", "text-[#6B8E4E]"),
    ("text-emerald-300", "text-[#6B8E4E]"),
    ("bg-emerald-950/90", "bg-[#EAF2E4]"),
    ("bg-emerald-950/80", "bg-[#EAF2E4]"),
    ("bg-emerald-950/40", "bg-[#EAF2E4]"),
    ("bg-emerald-950/30", "bg-[#EAF2E4]"),
    ("bg-emerald-950", "bg-[#EAF2E4]"),
    ("border-emerald-800/40", "border-[#C5DCB8]"),
    ("border-emerald-800/60", "border-[#C5DCB8]"),
    ("border-emerald-800", "border-[#C5DCB8]"),
    ("border-emerald-700", "border-[#C5DCB8]"),
    ("border-emerald-600/60", "border-[#C5DCB8]"),
    ("text-rose-400", "text-[#B3541E]"),
    ("text-rose-300", "text-[#B3541E]"),
    ("text-rose-200", "text-[#B3541E]"),
    ("bg-rose-950/90", "bg-[#FDF0E9]"),
    ("bg-rose-950/80", "bg-[#FDF0E9]"),
    ("bg-rose-950/40", "bg-[#FDF0E9]"),
    ("bg-rose-950", "bg-[#FDF0E9]"),
    ("border-rose-800/80", "border-[#F3CDBC]"),
    ("border-rose-800/60", "border-[#F3CDBC]"),
    ("border-rose-800/40", "border-[#F3CDBC]"),
    ("border-rose-800", "border-[#F3CDBC]"),
    ("border-rose-600/60", "border-[#F3CDBC]"),
    ("text-amber-400", "text-[#B3541E]"),
    ("text-amber-300/90", "text-[#B3541E]"),
    ("text-amber-300", "text-[#B3541E]"),
    ("text-amber-200", "text-[#B3541E]"),
    ("bg-amber-950/80", "bg-[#FDF0E9]"),
    ("bg-amber-950/40", "bg-[#FDF0E9]"),
    ("bg-amber-950/30", "bg-[#FDF0E9]"),
    ("bg-amber-950", "bg-[#FDF0E9]"),
    ("border-amber-800/60", "border-[#F3CDBC]"),
    ("border-amber-800/40", "border-[#F3CDBC]"),
    ("border-amber-800", "border-[#F3CDBC]"),
    ("border-amber-700", "border-[#F3CDBC]"),
    ("text-purple-400", "text-[#7C3F00]"),
    ("text-purple-300", "text-[#7C3F00]"),
    ("bg-purple-950/80", "bg-[#FAF7F2]"),
    ("bg-purple-950/40", "bg-[#FAF7F2]"),
    ("bg-purple-950", "bg-[#FAF7F2]"),
    ("border-purple-800/40", "border-[#E5DDD0]"),
    ("border-purple-800", "border-[#E5DDD0]"),
    ("text-cyan-400", "text-[#7C3F00]"),
    ("text-cyan-300", "text-[#7C3F00]"),
    ("bg-cyan-950/80", "bg-[#FAF7F2]"),
    ("border-cyan-800/60", "border-[#E5DDD0]"),
]

for src, dst in replacements:
    content = content.replace(src, dst)

# Fix text-white on headings and text
# Regex replace text-white when not in a primary filled button
content = re.sub(r'text-white(?!.*(?:bg-\[#7C3F00\]|bg-\[#B3541E\]|bg-\[#6B8E4E\]))', 'text-[#3E2C1C]', content)

# Check active tab button styling
content = content.replace('border-electric-500 text-white bg-electric-950/20', 'border-[#7C3F00] text-[#7C3F00] bg-[#FAF7F2] font-bold')
content = content.replace('bg-electric-600 text-white', 'bg-[#7C3F00] text-white')
content = content.replace('focus:border-electric-500', 'focus:border-[#7C3F00]')

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated admin page styles successfully.")
