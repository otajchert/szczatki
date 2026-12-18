FROM restic/restic:0.20.0 AS restic

FROM mysql:8.4
RUN microdnf update -y && microdnf remove -y mysql-shell && microdnf clean all && rm /usr/local/bin/gosu
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY --chmod=755 backup nightly copy /usr/local/bin/
ENTRYPOINT []
CMD ["nightly"]
