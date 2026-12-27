@REM Maven Wrapper script for Windows
@REM
@REM To use Maven Wrapper, run:
@REM     mvnw.cmd spring-boot:run

@echo off
setlocal enabledelayedexpansion

set WRAPPER_JAR=%~dp0\.mvn\wrapper\maven-wrapper.jar
set WRAPPER_PROPERTIES=%~dp0\.mvn\wrapper\maven-wrapper.properties
set MAVEN_HOME=%~dp0\.mvn\wrapper\maven

if not exist "%WRAPPER_JAR%" (
    echo Downloading Maven Wrapper...
    powershell -Command "(New-Object Net.WebClient).DownloadFile('https://repo.maven.apache.org/maven2/org/apache/maven/wrapper/maven-wrapper/3.2.0/maven-wrapper-3.2.0.jar', '%WRAPPER_JAR%')"
)

if not exist "%MAVEN_HOME%" (
    echo Downloading Maven 3.9.6...
    powershell -Command "& {$ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.6/apache-maven-3.9.6-bin.zip' -OutFile '%TEMP%\maven.zip'; Expand-Archive '%TEMP%\maven.zip' -DestinationPath '%~dp0\.mvn\wrapper'; Move-Item '%~dp0\.mvn\wrapper\apache-maven-3.9.6' '%MAVEN_HOME%'}"
)

java -cp "%WRAPPER_JAR%" "-Dmaven.multiModuleProjectDirectory=%cd%" org.apache.maven.wrapper.MavenWrapperMain %*

endlocal
