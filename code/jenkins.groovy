pipeline {
    agent any

    tools {
        jdk 'jdk17'
        nodejs 'node18'
    }
    environment {
        SCANNER_HOME = tool 'sonar-scanner'
    }

    stages{
        stage('code-checkout'){
            steps{
               git branch: 'main', changelog: false, poll: false, url: 'https://github.com/YOUR-USERNAME/YOUR-REPO.git'
            }
        }
        stage('sonar-analysis'){
            steps{
               withSonarQubeEnv('sonar-server') {
                sh '''$SCANNER_HOME/bin/sonar-scanner -Dsonar.projectName=CineVerse \
                    -Dsonar.projectKey=CineVerse'''
                }
            }
        }
        stage("quality gate") {
            steps {
                script {
                    waitForQualityGate abortPipeline: false, credentialsId: 'sonar-token'
                }
            }
        }
        stage('Install Dependencies') {
            steps {
                sh "npm install"
            }
        }
        stage('TRIVY FS SCAN') {
            steps {
                sh "trivy fs . > trivyfs.txt"
            }
        }
        stage("Docker Build & Push"){
            steps{
                script{
                   // add the TMDB key as a Jenkins "Secret text" credential with ID: tmdb-key
                   withCredentials([string(credentialsId: 'tmdb-key', variable: 'TMDB_KEY')]) {
                       withDockerRegistry(credentialsId: 'docker', toolName: 'docker') {
                           sh 'docker build --build-arg TMDB_V3_API_KEY=$TMDB_KEY -t cineverse:v1 .'
                           sh "docker tag cineverse:v1 YOUR_DOCKERHUB_USERNAME/cineverse:v1"
                           sh "docker push YOUR_DOCKERHUB_USERNAME/cineverse:v1"
                       }
                   }
                }
            }
        }
        stage("TRIVY"){
            steps{
                sh "trivy image YOUR_DOCKERHUB_USERNAME/cineverse:v1 > trivyimage.txt"
            }
        }
        stage('Deploy to container'){
            steps{
                sh 'docker rm -f cineverse || true'
                sh 'docker run -d --name cineverse -p 8082:80 YOUR_DOCKERHUB_USERNAME/cineverse:v1'
            }
        }
    }
}
