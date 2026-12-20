FROM node:22-bookworm-slim AS ui
WORKDIR /build
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY index.html tsconfig.json vite.config.js postcss.config.cjs ./
COPY src src
COPY public public
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements*.txt ./
RUN pip install --no-cache-dir -r requirements.txt 'psycopg[binary]>=3.2,<4' 'neo4j>=5.25,<6'
ARG WITH_ML=0
RUN if [ "$WITH_ML" = 1 ]; then pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir -r requirements-ml.txt && python -m spacy download en_core_web_sm; fi
COPY backend backend
COPY --from=ui /build/dist dist
RUN useradd -m training
USER training
ENV LOCAL_DEMO=0 PYTHONDONTWRITEBYTECODE=1
EXPOSE 8000
CMD ["uvicorn","backend.app:app","--host","0.0.0.0","--port","8000","--workers","1"]
