// Start the installed compiled application only on loopback, in a fresh QA DB.
const {createRequire}=require('node:module');
const path=require('node:path');
const root=process.argv[2];
if(!/^commerceiq_qa_[0-9a-f]{12}$/.test(process.env.DB_NAME||''))throw Error('Isolated database required');
const req=createRequire(path.join(root,'backend','package.json'));
const dist=path.join(root,'backend','dist');
req('reflect-metadata');
const {NestFactory}=req('@nestjs/core');
const {ValidationPipe}=req('@nestjs/common');
const {JwtService}=req('@nestjs/jwt');
const {AppModule}=req(path.join(dist,'app.module.js'));
const {AuthService}=req(path.join(dist,'modules','auth','auth.service.js'));
const {attachChat}=req(path.join(dist,'modules','marketplace','live-chat.js'));
(async()=>{const app=await NestFactory.create(AppModule);app.setGlobalPrefix('api');app.enableCors({origin:'http://localhost:5173'});app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}));attachChat(app.getHttpServer(),app.get(JwtService),app.get(AuthService),'http://localhost:5173');await app.listen(Number(process.env.PORT),'127.0.0.1');})().catch(()=>{console.error('QA backend could not start');process.exitCode=1});
