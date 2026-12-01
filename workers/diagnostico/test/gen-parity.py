#!/usr/bin/env python3
"""Regenerate test/parity.json from the diagnostico-pyme skill's calc_diagnostico.py.

Usage: python3 test/gen-parity.py <path to SKILL.md> > test/parity.json
Pulls the Python block out of the skill, runs it on seeded random inputs, and
records inputs and outputs so calc.test.ts can check the TypeScript port.
"""
import json, random, re, subprocess, sys, tempfile, os

SUELDOS = {"hasta_600k": 500000, "600k_1m": 800000, "1m_1.5m": 1250000,
           "1.5m_2.5m": 2000000, "mas_2.5m": 3000000}

skill = open(sys.argv[1], encoding="utf-8").read()
code = re.search(r"```python\n(#!/usr/bin/env python3.*?)```", skill, re.S).group(1)
tmp = tempfile.mkdtemp()
script = os.path.join(tmp, "calc_diagnostico.py")
open(script, "w", encoding="utf-8").write(code)

rng = random.Random(20261201)
cases = []
for _ in range(60):
    uf = round(rng.uniform(38000, 45000), 2)
    tareas, juicio = [], []
    for i in range(rng.randint(1, 3)):
        t = {"proceso": f"Tarea {i}", "veces_semana": rng.randint(1, 150),
             "min_vez": rng.choice([2, 5, 6, 10, 15, 30, 45]),
             "sueldo": rng.choice(list(SUELDOS))}
        if rng.random() < 0.6:
            t["errores_semana"] = rng.randint(0, 8)
            t["costo_error"] = rng.choice([5000, 12500, 25000, 80000])
        tareas.append(t)
        juicio.append({"nombre": f"Tarea {i}",
            "notas": {k: rng.randint(1, 5) for k in ("urgencia", "factibilidad", "rapidez")},
            "reduccion_horas": rng.choice([0.25, 0.5, 0.75, 1]),
            "reduccion_errores": rng.choice([0, 0.25, 0.5, 0.75])})
    entrada = {"valor_uf": uf, "dolores": [], "estimacion": {"tarifa_uf_h": 1,
        "dolor_elegido": juicio[0]["nombre"], "horas": {"x": 1}}}
    for t, j in zip(tareas, juicio):
        d = {"nombre": j["nombre"], "veces_semana": t["veces_semana"], "min_vez": t["min_vez"],
             "valor_hora": SUELDOS[t["sueldo"]] / 180, "notas": j["notas"],
             "reduccion_horas": j["reduccion_horas"], "reduccion_errores": j["reduccion_errores"]}
        if "errores_semana" in t:
            d["errores_semana"], d["costo_error"] = t["errores_semana"], t["costo_error"]
        entrada["dolores"].append(d)
    path = os.path.join(tmp, "entrada.json")
    json.dump(entrada, open(path, "w"))
    out = json.loads(subprocess.run(["python3", script, path], capture_output=True, text=True, check=True).stdout)
    cases.append({"uf": uf, "tareas": tareas, "juicio": juicio,
                  "dolores": out["dolores"], "matriz": out["matriz"]})
print(json.dumps(cases, ensure_ascii=False))
