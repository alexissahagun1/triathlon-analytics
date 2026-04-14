-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Athlete" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "weightKg" REAL NOT NULL DEFAULT 70,
    "ftp" INTEGER,
    "cp" INTEGER,
    "wPrime" INTEGER,
    "maxHR" INTEGER,
    "lthr" INTEGER,
    "restingHR" INTEGER,
    "vo2max" REAL,
    "teamId" TEXT NOT NULL,
    "garminConnected" BOOLEAN NOT NULL DEFAULT false,
    "garminTokens" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Athlete_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "athleteId" TEXT NOT NULL,
    "sport" TEXT NOT NULL,
    "startTime" DATETIME NOT NULL,
    "durationSecs" INTEGER NOT NULL,
    "distanceKm" REAL NOT NULL,
    "sourceFilename" TEXT,
    "deviceName" TEXT,
    "metrics" TEXT,
    "samples" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Activity_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "Athlete" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Athlete_email_key" ON "Athlete"("email");

-- CreateIndex
CREATE INDEX "Activity_athleteId_startTime_idx" ON "Activity"("athleteId", "startTime");
