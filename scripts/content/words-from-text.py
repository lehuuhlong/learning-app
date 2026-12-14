import json, sys, glob, os
# Line format: headword ;; reading ;; pos,pos ;; meaning_vi ;; han_viet ;; example_ja ;; example_vi ;; topic
out = []
for path in sys.argv[2:]:
    for n, line in enumerate(open(path, encoding="utf-8"), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split(";;")]
        if len(parts) != 8:
            sys.exit(f"{path}:{n}: expected 8 fields, got {len(parts)}: {line}")
        hw, rd, pos, mean, hv, ja, vi, topic = parts
        item = {"headword": hw, "reading": rd, "pos": [p for p in pos.split(",") if p],
                "meaning_vi": mean, "han_viet": hv, "examples": [{"ja": ja, "vi": vi}] if ja else [],
                "topics": [t for t in topic.split(",") if t]}
        out.append(item)
with open(sys.argv[1], "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in out) + "\n]\n")
print(len(out), "words")
