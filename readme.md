# CineVerse – Movie Streaming Website (React + Vite + TMDB)

CineVerse is a Netflix-style movie website: animated hero, trailer previews on hover,
mood picker, "Surprise me", My List and search. Posters and trailers come from TMDB.

Project layout (same as the original Netflix-clone project):

```
Dockerfile              build with yarn, serve with nginx on port 80
Kubernetes/             deployment.yml, service.yml, node-service.yaml
code/jenkins.groovy     Jenkins pipeline (Sonar, Trivy, Docker, deploy)
index.html              Vite entry page
public/                 icons, manifest
src/                    CineVerse React app (App.jsx, api.js, styles.css)
```

## Get the TMDB API key
1. Create an account on https://www.themoviedb.org
2. Profile -> Settings -> API -> Create -> copy the **API Key (v3 auth)**

## Run locally
```
cp .env.example .env        # put your key in VITE_APP_TMDB_V3_API_KEY
yarn install                # or: npm install
yarn dev                    # http://localhost:5173
```

## Run with Docker
```
docker build --build-arg TMDB_V3_API_KEY=<your_key> -t cineverse .
docker run -d -p 8082:80 cineverse        # http://localhost:8082
```

## Deploy
- CI/CD: see `pipeline-setup.md`, `pipeline.txt` and `code/jenkins.groovy`
- Kubernetes: `kubectl apply -f Kubernetes/deployment.yml -f Kubernetes/service.yml`
  (set your image name in `deployment.yml` first)

> The key is baked into the JavaScript at build time (same as the original Netflix-clone setup),
> so anyone can see it in the browser. Use a free TMDB key only, and never commit it to GitHub.

Movie data and images by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
