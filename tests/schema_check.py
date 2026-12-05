"""Validates question-bank/ against question-bank/schema/.  python3 tests/schema_check.py   (needs: pip install jsonschema)"""
import json, pathlib, sys
from jsonschema import Draft202012Validator

bank = pathlib.Path(__file__).resolve().parent.parent / "question-bank"
load = lambda p: json.loads(p.read_text(encoding="utf-8"))
schema = {p.name.split(".")[0]: Draft202012Validator(load(p)) for p in (bank / "schema").glob("*.schema.json")}
checks = [("manifest", bank / "manifest.json"), ("taxonomy", bank / "taxonomy.json")]
for lang in ("en", "bn", "hi"):
    for p in sorted((bank / lang).glob("*.json")):
        checks.append(("explanation-file" if p.stem == "explanations" else "question-file", p))
bad = 0
for name, path in checks:
    for err in schema[name].iter_errors(load(path)):
        bad += 1
        print("FAIL", path.relative_to(bank), list(err.path), err.message[:120])
# the schema must also reject broken records
good = load(bank / "en" / "mcq.json")
for change in ({"difficulty": "extreme"}, {"options": ["a", "a"]}, {"correctAnswer": "1"}, {"language": "fr"}, {"explanation": " "}):
    broken = dict(good, questions=[dict(good["questions"][0], **change)])
    if schema["question-file"].is_valid(broken):
        bad += 1
        print("FAIL schema accepted", change)
print(f"schema: {len(checks)} files checked, {bad} problem(s)")
sys.exit(1 if bad else 0)
