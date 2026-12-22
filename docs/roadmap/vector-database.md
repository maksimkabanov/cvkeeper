# Vector database

**Not needed now.** Embeddings find similar texts among more than fits into one request. Tailoring compares one
profile with one vacancy, and both fit whole; finding similar pieces first would only lose some of them.

| Where | Needed? |
| ----- | ------- |
| Tailoring (item 27), reading a file (item 10), translation | No: everything is in the request |
| "Kubernetes" and "k8s" as one skill | No: a short list of synonyms, and the model knows them |
| Search in one's own profiles | No: 10–30 profiles, plain text search |
| Company: people by skills and years (later idea) | Not at first: filters on JSON Resume and the full-text search of Postgres, which also explain why a person was found |
| Company or recruiter: people for a vacancy described in free text, among hundreds of profiles | **Yes, the first real case**: embeddings pick about 20 candidates after the filters and the access check, then the model compares them |

When that case comes:

- **pgvector in the Postgres we have**, not a separate service: the access policy and deletion stay in the same queries,
  and the server has no memory for one more. The `postgres:16-alpine` image lacks the extension, so every compose file
  and the restore check need another image.
- One vector per job or project, not per resume, with the model's name and a hash of the text, to recompute only what
  changed. 2,000 profiles of 20 pieces are about 160 MB (1,024 dimensions, 4 bytes each). Within one company an exact
  search is enough; an index can wait.
- Anthropic has no embedding model, so this means a second provider in the privacy policy, or a small open model on
  other hardware. Vectors of a resume are personal data too and are deleted with the profile.
- Before building it, compare it with the full-text search on real queries.

---
