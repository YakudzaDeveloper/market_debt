import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import part1, part2, part3, part4, part5, part6
T = part1.T
out = os.path.join(os.path.dirname(__file__), "..", "..", "locales")
for i, lang in enumerate(["kaa", "uz", "ru", "en"]):
    d = {k: v[i] for k, v in sorted(T.items())}
    with open(os.path.join(out, lang + ".json"), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
print(len(T), "keys")
