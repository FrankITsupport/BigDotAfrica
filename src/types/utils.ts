// Utility Types

// Make all properties optional
export type Partial<T> = {
  [P in keyof T]?: T[P];
};

// Make all properties required
export type Required<T> = {
  [P in keyof T]-?: T[P];
};

// Pick specific properties from a type
export type Pick<T, K extends keyof T> = {
  [P in K]: T[P];
};

// Omit specific properties from a type
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;

// Create a type with some properties optional
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// Create a type with some properties required
export type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

// Nullable type
export type Nullable<T> = T | null;

// Optional type
export type Optional<T> = T | undefined;

// Maybe type (nullable or undefined)
export type Maybe<T> = T | null | undefined;

// Non-nullable type
export type NonNullable<T> = T extends null | undefined ? never : T;

// Array element type
export type ArrayElement<T> = T extends (infer U)[] ? U : never;

// Promise value type
export type PromiseValue<T> = T extends Promise<infer U> ? U : never;

// Function return type
export type ReturnType<T> = T extends (...args: any[]) => infer R ? R : never;

// Function parameters type
export type Parameters<T> = T extends (...args: infer P) => any ? P : never;

// Deep partial type
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Deep required type
export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
};

// Flatten type (remove nested objects)
export type Flatten<T> = T extends object
  ? T extends infer O
    ? { [K in keyof O]: O[K] }
    : never
  : T;

// Key-value pair type
export type KeyValuePair<K = string, V = any> = {
  key: K;
  value: V;
};

// Dictionary type
export type Dictionary<T = any> = Record<string, T>;

// Enum values type
export type EnumValues<T> = T[keyof T];

// String literal union type
export type StringLiteral<T> = T extends string ? T : never;

// Number literal union type
export type NumberLiteral<T> = T extends number ? T : never;

// Boolean literal union type
export type BooleanLiteral<T> = T extends boolean ? T : never;

// Branded type for type safety
export type Brand<T, B> = T & { __brand: B };

// ID types
export type ID = Brand<string, 'ID'>;
export type VideoID = Brand<string, 'VideoID'>;
export type ChannelID = Brand<string, 'ChannelID'>;
export type EpisodeID = Brand<string, 'EpisodeID'>;

// Date string type
export type DateString = Brand<string, 'DateString'>;

// ISO duration string type (PT4M13S)
export type ISODuration = Brand<string, 'ISODuration'>;

// URL string type
export type URLString = Brand<string, 'URLString'>;

// Email string type
export type EmailString = Brand<string, 'EmailString'>;

// Validation result type
export type ValidationResult<T> = 
  | { success: true; data: T }
  | { success: false; errors: string[] };

// Result type for operations that can fail
export type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

// Async result type
export type AsyncResult<T, E = Error> = Promise<Result<T, E>>;

// Event handler type
export type EventHandler<T = any> = (event: T) => void;

// Async event handler type
export type AsyncEventHandler<T = any> = (event: T) => Promise<void>;

// Callback type
export type Callback<T = void> = () => T;

// Async callback type
export type AsyncCallback<T = void> = () => Promise<T>;

// Predicate type
export type Predicate<T> = (value: T) => boolean;

// Async predicate type
export type AsyncPredicate<T> = (value: T) => Promise<boolean>;

// Comparator type
export type Comparator<T> = (a: T, b: T) => number;

// Transformer type
export type Transformer<T, U> = (value: T) => U;

// Async transformer type
export type AsyncTransformer<T, U> = (value: T) => Promise<U>;

// Reducer type
export type Reducer<T, U> = (accumulator: U, current: T) => U;

// Async reducer type
export type AsyncReducer<T, U> = (accumulator: U, current: T) => Promise<U>;

// Serializable type (for JSON)
export type Serializable = 
  | string 
  | number 
  | boolean 
  | null 
  | undefined
  | Serializable[] 
  | { [key: string]: Serializable };

// JSON type
export type JSON = Serializable;

// Environment type
export type Environment = 'development' | 'staging' | 'production' | 'test';

// Log level type
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// HTTP status code type
export type HttpStatusCode = 
  | 200 | 201 | 202 | 204
  | 300 | 301 | 302 | 304
  | 400 | 401 | 403 | 404 | 409 | 422 | 429
  | 500 | 501 | 502 | 503 | 504;

// MIME type
export type MimeType = 
  | 'application/json'
  | 'application/xml'
  | 'text/html'
  | 'text/plain'
  | 'text/css'
  | 'text/javascript'
  | 'image/jpeg'
  | 'image/png'
  | 'image/gif'
  | 'image/webp'
  | 'video/mp4'
  | 'video/webm'
  | 'audio/mp3'
  | 'audio/wav';

// Sort order type
export type SortOrder = 'asc' | 'desc';

// Sort direction type
export type SortDirection = 'ascending' | 'descending';

// Theme type
export type Theme = 'light' | 'dark' | 'auto';

// Device type
export type Device = 'mobile' | 'tablet' | 'desktop';

// Breakpoint type
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

// Color variant type
export type ColorVariant = 
  | 'primary' 
  | 'secondary' 
  | 'success' 
  | 'warning' 
  | 'error' 
  | 'info';

// Size variant type
export type SizeVariant = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// Position type
export type Position = 
  | 'top' 
  | 'bottom' 
  | 'left' 
  | 'right' 
  | 'center'
  | 'top-left' 
  | 'top-right' 
  | 'bottom-left' 
  | 'bottom-right';

// Alignment type
export type Alignment = 'start' | 'center' | 'end' | 'stretch';

// Justification type
export type Justification = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';