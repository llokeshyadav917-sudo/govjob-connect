FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
RUN npm install --omit=dev

COPY client ./client
COPY server ./server
RUN npm run build --workspace client

EXPOSE 4000
CMD ["npm", "run", "start", "--workspace", "server"]
