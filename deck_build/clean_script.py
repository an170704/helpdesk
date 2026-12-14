p = r"C:\Project\helpdesk\DEFENSE_SCRIPT.md"
lines = open(p, encoding="utf-8").read().splitlines()
out = []
for line in lines:
    s = line.rstrip()
    if s.strip().startswith("**[Slide"):
        continue
    if s.strip() == "---":
        continue
    if s.strip().startswith("“") and s.strip().endswith("”"):
        s = s.strip()[1:-1]
    out.append(s)
text = "\n".join(out)
text = text.replace("\n\n\n", "\n\n")
open(p, "w", encoding="utf-8").write(text)
print("cleaned", p)
