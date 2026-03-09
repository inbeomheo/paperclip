# Build Stage
FROM node:20-alpine as build
WORKDIR /app
COPY 251231_PipeMaster/package*.json ./
RUN npm install
COPY 251231_PipeMaster/ .
RUN npm run build

# Production Stage
FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY 251231_PipeMaster/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
