# BMO

## Sådan sætter du databasen op

1. Lav en database der hedder `bmo_import` i MySQL.
2. Kør SQL-filerne i mappen `sql` i denne rækkefølge:
   1. `rating.sql`
   2. `kort-koordinater.sql`
   3. `kuraterede-lister.sql`
   4. `forslag.sql`
3. Lav en `.env` fil i projektmappen:

```
DB_USER=root
DB_PASSWORD=dit-password
DB_NAME=bmo_import
```

4. Kør `npm install` og derefter `node server.js`.
5. Åbn http://127.0.0.1:3000 i browseren.
