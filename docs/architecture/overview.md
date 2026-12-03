# Planned architecture

```mermaid
flowchart LR
 Admin[Connect Hub Admin] --> API[Shared API]
 Website[Pepsi Demo Website] --> PublicAPI[Read-only Public API]
 API --> DB[(Connect Hub DB)]
 API --> Publish[Publishing Engine]
 Publish --> Snapshots[(Published Catalog Snapshots)]
 PublicAPI --> Snapshots
```
Admin and public website are separate apps in the same monorepo. They share API and data contracts, but the public website reads published snapshots only. Draft tables are not exposed to public endpoints.
