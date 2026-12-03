# Publishing rules — initial plan
1. Admin edits are draft changes until published.
2. Publish validates product completeness, pricing values, promotion dates and linked assets.
3. Publishing creates an immutable version/snapshot and records the publisher/time.
4. Public website API serves the latest successful snapshot.
5. Failed publication does not replace the current public snapshot.
6. Rollback selects a prior successful snapshot and publishes it as a new version.
7. Expired promotions are excluded from the public response.
