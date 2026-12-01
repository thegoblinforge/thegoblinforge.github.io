---
summary: "Un plugin de Claude Code que parte de pstack y recorta su proceso: una tarea de feature carga unos 16KB de texto de skills en vez de 58KB. Para planes con límite."
highlights:
  - value: "16KB"
    label: "de texto de skills por tarea de feature, antes 58KB"
  - value: "$0.66"
    label: "frente a $0.86 de pstack, en tres tareas con Sonnet"
  - value: "~25%"
    label: "más rápido que pstack en la misma prueba"
---

## Qué es

goblin-stack es un plugin de Claude Code. Es un fork de [pstack](https://github.com/cursor/plugins/tree/main/pstack), de Lauren Tan (MIT), que conserva los principios de ingeniería y las reglas de escritura de pstack y quita la mayor parte de su proceso multiagente.

Es para quienes tienen una suscripción con límites, como Claude Pro, y llegan al tope de uso.

## Qué cambió respecto de pstack

- La skill principal pesa menos de 6KB y usa los nombres de herramientas de Claude Code, así que no necesita adaptador.
- Los 22 principios viven en un solo archivo de referencia, que se lee solo cuando el índice de una línea no alcanza.
- El trabajo corre en la sesión principal. El reparto automático se detiene en dos subagentes.
- La elección de modelo parte en Haiku o Sonnet con esfuerzo bajo o medio.
- Las respuestas llegan en lenguaje cavernícola por defecto. Di "talk normal" para desactivarlo.

## Skills

`goblin` es el punto de entrada. Deriva a playbooks para features, corrección de bugs, refactors, investigaciones y pull requests. Las demás skills son `unslop`, `review`, `verify`, `how`, `figure-it-out`, `poke`, `tinker`, `interrogate`, `code-quality`, `typescript` y `setup-goblin`.

## Costo medido

En una CLI pequeña en Python con tres tareas (un bug, una feature y una pregunta sobre cómo funciona algo) usando Sonnet, goblin-stack costó $0.66 frente a $0.86 de pstack, y corrió cerca de un 25% más rápido. Ambos pasaron las 12 verificaciones.

## Instalación

```bash
claude plugin marketplace add thegoblinforge/goblin-stack
claude plugin install goblin-stack@goblin-stack
```

Luego ejecuta `/goblin-stack:goblin` en una sesión.
