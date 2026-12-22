"""Berechnet aus clicktt/reports/*.json und clicktt/tables.json alle Statistiken der Website
und schreibt sie als clicktt/stats.js (window.GSC_STATS). Kein Netzzugriff.
Einzel- und Doppelstatistiken: nur Erwachsenen-Spielbetrieb, kampflose Spiele zählen nicht."""
import json, glob, os
from datetime import date

ROMAN = {"II", "III", "IV", "V"}
FORM_N, FORM_MIN, FORM_DAYS = 10, 8, 45   # letzte 10 Einzel, mind. 8 gespielt, letzter Einsatz max. 45 Tage her
DOUBLES_MIN = 3

def is_gsc(n): return n.startswith("Güstrower SC") and "09" not in n
def team_of(n, rep):
    last = n.split()[-1]
    return last if last in ROMAN else rep["team"]

def played(g):
    return bool(g["point"] and g["sets"] and g["home"] and g["away"]
                and not any("nicht anwesend" in x for x in g["home"] + g["away"]))

def minutes(r):
    if not r.get("start") or not r.get("end"): return None
    m = lambda t: int(t[:-3]) * 60 + int(t[-2:])
    d = m(r["end"]) - m(r["start"])
    return d if d > 0 else None

def build(reports, tables):
    players, doubles, teams, results, flows, cards = {}, {}, {}, {}, {}, {}
    sets_n = balls = singles_n = 0
    longest_set = longest_match = None
    for r in sorted(reports, key=lambda r: (r["date"], r["time"] or "", r["meeting"])):
        h, a = map(int, r["score"].split(":"))
        for side in ("home", "away"):
            if not is_gsc(r[side]): continue
            tid, sign = team_of(r[side], r), 1 if side == "home" else -1
            opp = r["away" if side == "home" else "home"]
            diff = (h - a) * sign
            res = "S" if diff > 0 else "N" if diff < 0 else "U"
            teams.setdefault(tid, []).append({"d": r["date"], "opp": opp, "home": side == "home", "score": r["score"], "r": res, "m": r["meeting"]})
            if tid == r["team"]:
                results[r["meeting"]] = res
                flow = "".join("1" if (g["point"] == "1:0") == (sign == 1) else "0" for g in r["games"] if g["point"])
                if flow: flows[r["meeting"]] = flow
                # Ergebnisbild: Einzelsiege je Spieler (nicht bei der U19)
                top = {}
                for g in r["games"]:
                    if tid != "U19" and played(g) and not g["pos"].startswith("D") and (g["point"] == "1:0") == (sign == 1):
                        top[g[side][0]] = top.get(g[side][0], 0) + 1
                cards[r["meeting"]] = {"d": r["date"], "t": tid, "league": r["league"], "home": r["home"], "away": r["away"], "score": r["score"],
                                       "top": sorted(top.items(), key=lambda x: (-x[1], x[0]))[:4]}
            if tid == "U19": continue
            for g in r["games"]:
                if not played(g): continue
                sets = [tuple(map(int, s.split(":")))[::sign] for s in g["sets"]]
                won = (g["point"] == "1:0") == (sign == 1)
                sw, sl = sum(x > y for x, y in sets), sum(x < y for x, y in sets)
                entry = {"d": r["date"], "t": tid, "opp": opp, "s": f"{sw}:{sl}", "w": int(won),
                         "back": int(won and len(sets) >= 3 and all(x < y for x, y in sets[:2]))}
                if g["pos"].startswith("D"):
                    key = tuple(sorted(g[side]))
                    d = doubles.setdefault(key, {"names": list(key), "teams": [], "w": 0, "l": 0, "sw": 0, "sl": 0})
                    d["w" if won else "l"] += 1; d["sw"] += sw; d["sl"] += sl
                    if tid not in d["teams"]: d["teams"].append(tid)
                else:
                    players.setdefault(g[side][0], []).append(entry)
                for x, y in sets:
                    if longest_set is None or x + y > longest_set["sum"]:
                        longest_set = {"sum": x + y, "set": f"{x}:{y}", "names": g[side], "d": r["date"], "t": tid, "opp": opp}
        if r["team"] == "U19": continue
        for g in r["games"]:
            if not played(g): continue
            sets_n += len(g["sets"]); balls += sum(sum(map(int, s.split(":"))) for s in g["sets"])
            singles_n += not g["pos"].startswith("D")
        mins = minutes(r)
        if mins and (longest_match is None or mins > longest_match["min"]):
            longest_match = {"min": mins, "t": r["team"], "home": r["home"], "away": r["away"], "score": r["score"], "d": r["date"]}

    latest = max((r["date"] for r in reports), default=None)
    out = []
    for name, gs in players.items():
        streak = best = 0
        for g in gs:
            streak = streak + 1 if g["w"] else 0
            best = max(best, streak)
        by_team = {}
        for g in gs: by_team[g["t"]] = by_team.get(g["t"], 0) + 1
        five = [g for g in gs if g["s"] in ("3:2", "2:3")]
        last = gs[-FORM_N:]
        partners = sorted(({"with": next(n for n in d["names"] if n != name), "w": d["w"], "l": d["l"]}
                           for d in doubles.values() if name in d["names"]), key=lambda p: (-(p["w"] + p["l"]), p["with"]))
        out.append({"name": name, "teams": sorted(by_team, key=lambda t: -by_team[t]),
                    "w": sum(g["w"] for g in gs), "l": sum(not g["w"] for g in gs),
                    "sw": sum(int(g["s"][0]) for g in gs), "sl": sum(int(g["s"][2]) for g in gs),
                    "fw": sum(g["w"] for g in five), "fl": sum(not g["w"] for g in five),
                    "back": sum(g["back"] for g in gs), "best": best, "streak": streak,
                    "hot": len(gs) >= FORM_MIN and (date.fromisoformat(latest) - date.fromisoformat(gs[-1]["d"])).days <= FORM_DAYS,
                    "form": "".join(str(g["w"]) for g in last),
                    "formSets": sum(int(g["s"][0]) - int(g["s"][2]) for g in last),
                    "partners": partners,
                    "byTeam": {t: [sum(g["w"] for g in gs if g["t"] == t), sum(not g["w"] for g in gs if g["t"] == t)] for t in by_team},
                    "games": [{k: g[k] for k in ("d", "t", "opp", "s", "w")} for g in gs]})
    out.sort(key=lambda p: (-p["w"], p["l"], -(p["sw"] - p["sl"]), p["name"]))
    dbl = sorted((d for d in doubles.values() if d["w"] + d["l"] >= DOUBLES_MIN),
                 key=lambda d: (-d["w"], d["l"], -(d["sw"] - d["sl"]), d["names"]))
    def top(key, minimum=1):
        m = max((p[key] for p in out), default=0)
        return {"value": m, "names": [p["name"] for p in out if p[key] == m]} if m >= minimum else None
    adult = [r for r in reports if r["team"] != "U19"]
    return {"latest": latest, "tables": tables, "teams": teams, "results": results, "flows": flows, "cards": cards,
            "players": out, "doubles": dbl,
            "records": {"streak": top("best", 2), "five": top("fw", 2), "back": top("back"), "set": longest_set, "match": longest_match},
            "totals": {"matches": len(adult), "singles": singles_n, "sets": sets_n, "balls": balls, "players": len(out)}}

def main():
    reports = []
    for f in sorted(glob.glob("clicktt/reports/*.json")):
        with open(f, encoding="utf-8") as fh: reports.append(json.load(fh))
    tables = {}
    if os.path.exists("clicktt/tables.json"):
        with open("clicktt/tables.json", encoding="utf-8") as fh: tables = json.load(fh)
    stats = build(reports, tables)
    with open("clicktt/stats.js", "w", encoding="utf-8") as fh:
        fh.write("window.GSC_STATS = " + json.dumps(stats, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"Statistik: {len(reports)} Berichte, {len(stats['players'])} Spieler, {len(stats['doubles'])} Doppel")

if __name__ == "__main__":
    main()
