# Architecture

## Diagram
```mermaid
flowchart LR
  S[Ball simulator] -->|save| DB[(PostgreSQL)]
  S -->|ball event| H[WebSocket hub]
  S -->|ball event| AI[Commentary, scoring, summary]
  H --> C[React client]
  C -->|REST| API[Express API]
  API --> DB
  API --> L[Groq LLM]
  AI --> L
  AI --> DB
  AI -->|updates| H
```
The simulator, API and hub run in one Node process.

## Data model
| Table | Holds | Key rule |
|---|---|---|
| users | email, password hash, name, role | unique email |
| balls | every delivery and its commentary | unique (match_id, seq) |
| predictions | fan's range and points | one per user per over |
| messages | chat | linked to a user |
| summaries | innings summary | one per innings |

## Trade-offs
| Choice | Gain | Cost |
|---|---|---|
| One server | Simple to deploy | Cannot scale out yet |
| In-process events | No Redis needed | Only works on one instance |
| In-memory chat rate limit | Fast | Resets on restart |
| Code calculates Ask answers | No invented numbers | Fewer question types |
| AI commentary at most every 6 s | Stays within limits longer | Other balls use templates |
| Predictions panel polls | Simple code | Heavy load at scale |
| Old matches deleted | Saves storage | No long history |