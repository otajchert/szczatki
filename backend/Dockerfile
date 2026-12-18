FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /src
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S -g 101 app && adduser -S -u 100 -G app app \
    && apk upgrade --no-cache && apk add --no-cache vips-tools \
    && mkdir -p /data/originals /data/public /copies && chown -R app:app /data /copies
ENV VIPS_CONCURRENCY=1
WORKDIR /app
COPY --from=build /src/target/app.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-Xmx512m", "-XX:+ExitOnOutOfMemoryError", "-jar", "app.jar"]
