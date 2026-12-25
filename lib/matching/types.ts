import {
  NeedCategory,
  ResourceType,
  InstitutionStatus,
  MatchStatus,
  MatchFactorType,
} from "@/app/generated/prisma/client";

export type ProjectResourceData = {
  type: ResourceType;
  label: string;
  quantity?: number | null;
};

export type ProjectSkillData = {
  name: string;
};

export type ProjectScoringInput = {
  id?: string;
  category: NeedCategory;
  city: string;
  district?: string | null;
  startDate?: Date | null;
  endDate?: Date | null;
  budget?: number | null;
  volunteerCount?: number | null;
  resources: ProjectResourceData[];
  skills: ProjectSkillData[];
};

export type NeedResourceData = {
  type: ResourceType;
  label: string;
  quantity?: number | null;
};

export type NeedScoringData = {
  id?: string;
  category: NeedCategory;
  description: string;
  estimatedCost?: number | null;
  startDate?: Date | null;
  endDate?: Date | null;
  resources: NeedResourceData[];
};

export type InstitutionScoringInput = {
  id: string;
  name: string;
  city: string;
  district?: string | null;
  status: InstitutionStatus;
  needs: NeedScoringData[];
};

export type FactorScoreResult = {
  type: MatchFactorType;
  score: number | null;
  weight: number;
  evidence: string;
};

export type FinalMatchResult = {
  institutionId: string;
  institutionName: string;
  totalScore: number | null;
  completeness: number;
  status: MatchStatus;
  algorithmVersion: string;
  factors: FactorScoreResult[];
};
