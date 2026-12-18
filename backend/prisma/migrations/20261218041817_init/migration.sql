-- CreateEnum
CREATE TYPE "ApplicantType" AS ENUM ('single', 'couple');

-- CreateTable
CREATE TABLE "LenderRule" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "interestRate" DOUBLE PRECISION NOT NULL,
    "assessmentBuffer" DOUBLE PRECISION NOT NULL,
    "rentalIncomeShare" DOUBLE PRECISION NOT NULL,
    "creditCardCommitmentRate" DOUBLE PRECISION NOT NULL,
    "minLivingSingle" DOUBLE PRECISION NOT NULL,
    "minLivingCouple" DOUBLE PRECISION NOT NULL,
    "extraPerDependant" DOUBLE PRECISION NOT NULL,
    "maxDti" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LenderRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Scenario" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "applicantType" "ApplicantType" NOT NULL,
    "dependants" INTEGER NOT NULL,
    "netMonthlyIncome" DOUBLE PRECISION NOT NULL,
    "grossAnnualIncome" DOUBLE PRECISION NOT NULL,
    "rentalMonthlyIncome" DOUBLE PRECISION NOT NULL,
    "declaredLivingExpenses" DOUBLE PRECISION NOT NULL,
    "existingLoanRepayments" DOUBLE PRECISION NOT NULL,
    "existingLoanBalances" DOUBLE PRECISION NOT NULL,
    "creditCardLimits" DOUBLE PRECISION NOT NULL,
    "loanTermYears" INTEGER NOT NULL DEFAULT 30,
    "results" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Scenario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiCallLog" (
    "id" TEXT NOT NULL,
    "scenarioId" TEXT,
    "promptVersion" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "toolsCalled" TEXT[],
    "latencyMs" INTEGER NOT NULL,
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "success" BOOLEAN NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiCallLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LenderRule_code_key" ON "LenderRule"("code");
