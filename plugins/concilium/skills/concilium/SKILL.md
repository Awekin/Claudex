---
name: concilium
description: Convene a council of models (консилиум) on a question, decision, bug or code change. Codex and Antigravity models (Gemini 4 Hydrogen, Argon, Claude Opus) answer the same brief independently and in parallel; Claude chairs, verifies their claims against the code and gives one decision. Use whenever the user asks to "собери консилиум", "созови консилиум", "консилиум", "спроси несколько моделей", "пусть модели обсудят", "convene a council", "get opinions from several models", or for a multi-model review of their changes ("проверь изменения консилиумом").
---

# Concilium (консилиум)

Several models answer the same question **independently and in parallel**. You (Claude) are the chair:
you form your own view, brief the members, run them, check what they claim, and give the user **one decision**.
A consensus is not proof: a claim all members repeat is still checked against the code before you rely on it.

Members are the subagents of the other Claudex plugins, so their jobs also show up in the Codex · Antigravity
panel and in `/codex:status` and `/antigravity:status`:

| Member | How to call it (Agent tool) | Family |
|---|---|---|
| Codex | `subagent_type: "codex:codex-rescue"` | OpenAI GPT |
| Gemini 4 Hydrogen High | `subagent_type: "antigravity:antigravity"`, model `hydrogen-high` | Google Gemini |
| Gemini 4 Argon | `subagent_type: "antigravity:antigravity"`, model `argon` | Google Gemini |
| Claude Opus (Antigravity) | `subagent_type: "antigravity:antigravity"`, model `opus` | Anthropic Claude |

## 1. Pick the council

- **Default (small) council:** Codex + Gemini 4 Hydrogen High. You are the third voice.
- **Big council:** add Argon. Use it when the user asks for a big/extended council («большой», «расширенный»,
  «все модели»), or the stakes are high: architecture, security, data loss, a bug that survived 3+ attempts.
- **Members the user names** («консилиум из Codex и Opus», `--members codex,opus`): use exactly those.
- Prefer different families: diversity is the point. Do not seat two members of the same model.

## 2. Form your own view first

Before you launch anyone, write down your own short answer (2–4 lines) to the question: it is your vote and
keeps you from simply adopting the first member's answer. Read the code you need for that, but keep it brief.

## 3. Write the brief

One brief, identical for every member, in the user's language. Self-contained: members can read the repository
themselves (they run in the project directory) and also receive the recent conversation, but the brief alone must
say what is being decided.

```
Ты участник консилиума из нескольких моделей. Ответь самостоятельно; другие участники отвечают параллельно.
Ничего не меняй в файлах: это консультация.

Вопрос: <one clear question or decision to make>
Контекст: <project, what matters, constraints>
Где смотреть: <files, functions, commands; or "git diff" for a review>
Уже пробовали / известно: <attempts, facts, what was ruled out>

Ответь в формате:
1. Позиция: ответ или рекомендация в 1–3 предложениях.
2. Обоснование: главные аргументы; ссылайся на файл:строку, если смотрел код.
3. Риски и чего не хватает для уверенности.
4. Уверенность: высокая / средняя / низкая.
```

For a **review of changes** («проверь мои изменения консилиумом»), say which diff (`git diff`, staged, or the
branch against `main`), and ask for: does it do what it should, new bugs, missed edge cases, and a verdict
`APPROVE` or `REQUEST_CHANGES` with findings as `файл:строка — проблема`.

## 4. Run the members in parallel

Launch **all members in one message** (several Agent calls at once) and wait until every one has answered.
Every member runs read-only and in a fresh thread, so earlier work does not steer its answer:

- Codex: `subagent_type: "codex:codex-rescue"`, prompt:
  `--fresh Read-only consultation: do not edit files, do not add --write, run in the foreground (no --background). <brief>`
- Each Antigravity member: `subagent_type: "antigravity:antigravity"`, prompt:
  `Run the task with --model <alias> --read-only --fresh in the foreground. Task: <brief>`

Do not add `--no-context` unless the user asked not to share the conversation.

**If a member fails** (not installed, not signed in, usage limit or quota, error, empty answer), do not retry the
same member. Seat a substitute from another family in a second parallel call:

- Codex failed → Antigravity `opus`, then `argon`.
- An Antigravity model failed → the next one of `hydrogen-high`, `argon`, `opus` not yet seated; if `agy` itself
  is missing, the council goes on without Antigravity.
- The Antigravity card says when it fell back to another model. If that model is already seated, count it once.

The council needs at least one outside member besides you. With none, stop and say what to fix:
`/codex:setup` for Codex, installing and signing in to `agy` for Antigravity.

## 5. Check the claims

Compare the answers: where they agree, where they disagree, what only one member saw. Then check the concrete
claims the decision rests on (a function does X, a file has Y, a test fails) yourself: read the code, run a
command if it is cheap. A claim you could not check is reported as unchecked, and a claim that proved wrong is
dropped, even if every member made it.

## 6. A second round, only if it matters

If members disagree on the point the decision turns on, and checking the code did not settle it, run one more
round with the same members, in parallel. Do not name the models; give each member the other positions:

- Codex: `--resume Read-only, foreground, no --write. <round-2 text>`
- Antigravity: `Run with --model <same alias> --read-only (no --fresh, continue the conversation). Task: <round-2 text>`

```
Раунд 2. Другие участники считают:
— Участник A: <position>, потому что <argument>.
— Участник B: <position>, потому что <argument>.
Учитывая это, что ты рекомендуешь и почему? Если меняешь позицию, скажи, что тебя убедило.
```

At most two extra rounds; minor differences do not need one.

## 7. Report

Answer in the user's language, in this shape:

```
## Консилиум: <topic>
Участники: Claude (председатель) · Codex · Gemini 4 Hydrogen High · … · раундов: N

| Участник | Позиция | Уверенность |
|---|---|---|
| Claude | … | … |
| Codex | … | … |
| Gemini 4 Hydrogen High | … | … |

**Согласны:** …
**Расходятся:** … → как решилось (раунд 2, проверка кода) или что осталось открытым.
**Проверил сам:** … (что подтвердилось, что нет)

### Решение консилиума
<the decision and the next steps, in a few lines>
```

Say plainly who was missing and why (for example "Codex: лимит исчерпан, вместо него Claude Opus").
Do not paste the members' full cards; they stay available through `/codex:result` and `/antigravity:result`.

The council only advises. Change files after it only when the user asked for that («собери консилиум и почини»);
otherwise offer to apply the decision.
