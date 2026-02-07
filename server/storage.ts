import { eq, desc } from "drizzle-orm";
import { db } from "./db";
import {
  users, portfolios, investments, aiAgents, agentActivities, transactions,
  type User, type InsertUser,
  type Portfolio, type InsertPortfolio,
  type Investment, type InsertInvestment,
  type AiAgent, type InsertAiAgent,
  type AgentActivity, type InsertAgentActivity,
  type Transaction, type InsertTransaction,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getPortfolio(userId: string): Promise<Portfolio | undefined>;
  createPortfolio(data: InsertPortfolio): Promise<Portfolio>;
  updatePortfolio(id: string, data: Partial<Portfolio>): Promise<Portfolio | undefined>;
  getInvestments(userId: string): Promise<Investment[]>;
  createInvestment(data: InsertInvestment): Promise<Investment>;
  getAgents(): Promise<AiAgent[]>;
  getAgent(id: string): Promise<AiAgent | undefined>;
  createAgent(data: InsertAiAgent): Promise<AiAgent>;
  updateAgent(id: string, data: Partial<AiAgent>): Promise<AiAgent | undefined>;
  getAgentActivities(agentId?: string): Promise<AgentActivity[]>;
  createAgentActivity(data: InsertAgentActivity): Promise<AgentActivity>;
  getTransactions(userId: string): Promise<Transaction[]>;
  createTransaction(data: InsertTransaction): Promise<Transaction>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async getPortfolio(userId: string): Promise<Portfolio | undefined> {
    const [portfolio] = await db.select().from(portfolios).where(eq(portfolios.userId, userId));
    return portfolio;
  }

  async createPortfolio(data: InsertPortfolio): Promise<Portfolio> {
    const [portfolio] = await db.insert(portfolios).values(data).returning();
    return portfolio;
  }

  async updatePortfolio(id: string, data: Partial<Portfolio>): Promise<Portfolio | undefined> {
    const [portfolio] = await db.update(portfolios).set(data).where(eq(portfolios.id, id)).returning();
    return portfolio;
  }

  async getInvestments(userId: string): Promise<Investment[]> {
    return db.select().from(investments).where(eq(investments.userId, userId)).orderBy(desc(investments.createdAt));
  }

  async createInvestment(data: InsertInvestment): Promise<Investment> {
    const [investment] = await db.insert(investments).values(data).returning();
    return investment;
  }

  async getAgents(): Promise<AiAgent[]> {
    return db.select().from(aiAgents).orderBy(aiAgents.name);
  }

  async getAgent(id: string): Promise<AiAgent | undefined> {
    const [agent] = await db.select().from(aiAgents).where(eq(aiAgents.id, id));
    return agent;
  }

  async createAgent(data: InsertAiAgent): Promise<AiAgent> {
    const [agent] = await db.insert(aiAgents).values(data).returning();
    return agent;
  }

  async updateAgent(id: string, data: Partial<AiAgent>): Promise<AiAgent | undefined> {
    const [agent] = await db.update(aiAgents).set(data).where(eq(aiAgents.id, id)).returning();
    return agent;
  }

  async getAgentActivities(agentId?: string): Promise<AgentActivity[]> {
    if (agentId) {
      return db.select().from(agentActivities).where(eq(agentActivities.agentId, agentId)).orderBy(desc(agentActivities.createdAt)).limit(50);
    }
    return db.select().from(agentActivities).orderBy(desc(agentActivities.createdAt)).limit(50);
  }

  async createAgentActivity(data: InsertAgentActivity): Promise<AgentActivity> {
    const [activity] = await db.insert(agentActivities).values(data).returning();
    return activity;
  }

  async getTransactions(userId: string): Promise<Transaction[]> {
    return db.select().from(transactions).where(eq(transactions.userId, userId)).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(data: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(data).returning();
    return transaction;
  }
}

export const storage = new DatabaseStorage();
