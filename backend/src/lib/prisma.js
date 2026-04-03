import { PrismaClient } from '@prisma/client';

// Cria uma única conexão com o banco que é reutilizada no projeto inteiro
const prisma = new PrismaClient();

export default prisma;
