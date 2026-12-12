FROM restic/restic:0.20.0 AS restic

# same image as the database, so mysqldump matches the server
FROM mysql:8.4
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY --chmod=755 backup nightly copy /usr/local/bin/
ENTRYPOINT []
CMD ["nightly"]
