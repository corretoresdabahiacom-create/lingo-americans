export enum UserRole {
  ADMIN = 'ADMIN',
  STUDENT = 'STUDENT',
  GUEST = 'GUEST'
}

export interface User {
  email: string;
  role: UserRole;
  name: string;
}

export enum Level {
  BEGINNER = 'BEGINNER', // Kids / Foundation
  INTERMEDIATE = 'INTERMEDIATE', // High School / Teen
  ADVANCED = 'ADVANCED' // Professional / Adult
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  image?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}
