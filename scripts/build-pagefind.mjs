import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as pagefind from 'pagefind';
import { isUnusedPagefindUiAsset } from '../src/lib/pagefind-filter.ts';

const DIST_DIR = path.resolve('dist');
const PAGEFIND_DIR = path.join(DIST_DIR, 'pagefind');

async function writeFilteredFile(file) {
  if (isUnusedPagefindUiAsset(file.path)) {
    return;
  }

  const targetPath = path.resolve(PAGEFIND_DIR, file.path);

  if (targetPath !== PAGEFIND_DIR && !targetPath.startsWith(`${PAGEFIND_DIR}${path.sep}`)) {
    throw new Error(`Refusing to write outside dist/pagefind/: ${file.path}`);
  }

  await mkdir(path.dirname(targetPath), { recursive: true });

  await writeFile(targetPath, file.content);
}

async function buildPagefindIndex() {
  await rm(PAGEFIND_DIR, { recursive: true, force: true });

  const { errors: createErrors, index } = await pagefind.createIndex();

  if (createErrors.length > 0 || !index) {
    throw new Error(`Pagefind createIndex failed: ${createErrors.join('; ') || 'missing index'}`);
  }

  try {
    const { errors: indexErrors, page_count: pageCount } = await index.addDirectory({
      path: DIST_DIR,
    });

    if (indexErrors.length > 0) {
      throw new Error(`Pagefind addDirectory failed: ${indexErrors.join('; ')}`);
    }

    if (pageCount === 0) {
      throw new Error('Pagefind indexed 0 pages from dist/.');
    }

    const { errors: fileErrors, files } = await index.getFiles();

    if (fileErrors.length > 0) {
      throw new Error(`Pagefind getFiles failed: ${fileErrors.join('; ')}`);
    }

    for (const file of files) {
      await writeFilteredFile(file);
    }
  } finally {
    await pagefind.close();
  }
}

await buildPagefindIndex();
