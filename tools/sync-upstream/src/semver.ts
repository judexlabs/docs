const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

const DIGITS_ONLY = /^\d+$/;

export interface Semver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
  build?: string;
}

export function parseSemver(input: string) {
  if (typeof input !== 'string') {
    throw new TypeError('SemVer value must be a string');
  }

  const match = SEMVER_PATTERN.exec(input);

  if (!match) {
    throw new Error(`Invalid SemVer string: ${input}`);
  }

  const parsed: Semver = {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };

  if (match[5] !== undefined) {
    parsed.build = match[5];
  }

  return parsed;
}

function compareIdentifiers(a: string, b: string) {
  if (a === b) {
    return 0 as const;
  }

  const aIsNum = DIGITS_ONLY.test(a);
  const bIsNum = DIGITS_ONLY.test(b);

  if (aIsNum && bIsNum) {
    return Number(a) < Number(b) ? (-1 as const) : (1 as const);
  }

  if (aIsNum !== bIsNum) {
    return aIsNum ? (-1 as const) : (1 as const);
  }

  return a < b ? (-1 as const) : (1 as const);
}

export function compareSemver(a: string, b: string) {
  const left = parseSemver(a);
  const right = parseSemver(b);

  if (left.major !== right.major) {
    return left.major < right.major ? (-1 as const) : (1 as const);
  }

  if (left.minor !== right.minor) {
    return left.minor < right.minor ? (-1 as const) : (1 as const);
  }

  if (left.patch !== right.patch) {
    return left.patch < right.patch ? (-1 as const) : (1 as const);
  }

  const leftHasPre = left.prerelease.length > 0;
  const rightHasPre = right.prerelease.length > 0;

  if (!leftHasPre && !rightHasPre) {
    return 0 as const;
  }

  if (!leftHasPre) {
    return 1 as const;
  }

  if (!rightHasPre) {
    return -1 as const;
  }

  const count = Math.min(left.prerelease.length, right.prerelease.length);

  for (let i = 0; i < count; i += 1) {
    const diff = compareIdentifiers(left.prerelease[i], right.prerelease[i]);

    if (diff !== 0) {
      return diff;
    }
  }

  if (left.prerelease.length === right.prerelease.length) {
    return 0 as const;
  }

  return left.prerelease.length < right.prerelease.length ? (-1 as const) : (1 as const);
}

export function getMajorMinor(version: string) {
  const parsed = parseSemver(version);

  return `${parsed.major}.${parsed.minor}`;
}
