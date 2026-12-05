FROM node:22-alpine

WORKDIR /app
COPY server.js index.html styles.css app.js schematic3d.js photoGuide.js errorCodes.js decisionVerifier.js ./
COPY img/ ./img/
COPY sim/ ./sim/

ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
