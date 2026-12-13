# Build stage: compile the jar with Maven on Java 25
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN sh ./mvnw -B -q dependency:go-offline
COPY src src
RUN sh ./mvnw -B -DskipTests package

# Run stage: a smaller image with only Java and the jar
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Render sends traffic to port 10000 by default (set SERVER_PORT=10000 on Render)
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "app.jar"]
