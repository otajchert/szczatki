FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /src
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre-alpine
# system fixes published since the base image was made
RUN apk upgrade --no-cache && apk add --no-cache vips-tools \
    && addgroup -S app && adduser -S app -G app \
    && mkdir -p /data/originals /data/public /copies && chown -R app:app /data /copies
# one thread: half the memory, other core stays free for the site
ENV VIPS_CONCURRENCY=1
WORKDIR /app
COPY --from=build /src/target/app.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-Xmx512m", "-XX:+ExitOnOutOfMemoryError", "-jar", "app.jar"]
