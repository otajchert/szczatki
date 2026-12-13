FROM restic/restic:0.20.0 AS restic

# same image as the database, so mysqldump matches the server
FROM mysql:8.4
# system fixes published since the base image was made; mysql shell (with its own python)
# and gosu come with the image but a backup never uses them
RUN microdnf update -y && microdnf remove -y mysql-shell && microdnf clean all && rm /usr/local/bin/gosu
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY --chmod=755 backup nightly copy /usr/local/bin/
ENTRYPOINT []
CMD ["nightly"]
