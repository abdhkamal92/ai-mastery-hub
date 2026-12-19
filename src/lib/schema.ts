/** JSON Schema generation + a small validator for the schema builder (subset: object of typed fields). */
export type FieldType = 'string' | 'number' | 'boolean' | 'enum' | 'string[]';
export interface Field {
  name: string;
  type: FieldType;
  required: boolean;
  description: string;
  options?: string[];
}

export function toJsonSchema(fields: Field[]): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  for (const f of fields) {
    const base: Record<string, unknown> = f.description ? { description: f.description } : {};
    if (f.type === 'enum') properties[f.name] = { type: 'string', enum: f.options ?? [], ...base };
    else if (f.type === 'string[]') properties[f.name] = { type: 'array', items: { type: 'string' }, ...base };
    else properties[f.name] = { type: f.type, ...base };
  }
  return { type: 'object', properties, required: fields.filter((f) => f.required).map((f) => f.name), additionalProperties: false };
}

export function validate(fields: Field[], value: unknown): string[] {
  const errs: string[] = [];
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return ['Top level must be a JSON object'];
  const obj = value as Record<string, unknown>;
  const known = new Set(fields.map((f) => f.name));
  for (const k of Object.keys(obj)) if (!known.has(k)) errs.push(`Unexpected field "${k}"`);
  for (const f of fields) {
    const v = obj[f.name];
    if (v === undefined) {
      if (f.required) errs.push(`Missing required field "${f.name}"`);
      continue;
    }
    const bad = (exp: string) => errs.push(`"${f.name}" should be ${exp}`);
    if (f.type === 'string' && typeof v !== 'string') bad('a string');
    if (f.type === 'number' && typeof v !== 'number') bad('a number');
    if (f.type === 'boolean' && typeof v !== 'boolean') bad('true or false');
    if (f.type === 'enum' && !(f.options ?? []).includes(v as string)) bad(`one of ${(f.options ?? []).join(', ')}`);
    if (f.type === 'string[]' && !(Array.isArray(v) && v.every((x) => typeof x === 'string'))) bad('an array of strings');
  }
  return errs;
}
