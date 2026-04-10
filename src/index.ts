import type { AstroIntegration } from 'astro';
import fs from 'node:fs';
import path from 'node:path';

export interface AstroPlugOptions {
  enabled?: boolean;
  forceOverwrite?: boolean;
}

// Definimos la estructura para evitar el error de tipo 'never'
interface VSCodeExtensions {
  recommendations: string[];
}

export default function astroPlug(options: AstroPlugOptions = {}): AstroIntegration {
  const { enabled = true, forceOverwrite = false } = options;

  return {
    name: 'astro-plug',
    hooks: {
      'astro:config:setup': async ({ logger }) => {
        if (!enabled) return;

        const projectRoot = process.cwd();

        // 1. CREACIÓN DE DOTFILES
        const configFiles = {
          '.prettierrc.mjs': `/** @type {import("prettier").Config} */\nexport default {\n  plugins: ['prettier-plugin-astro'],\n  overrides: [{ files: '*.astro', options: { parser: 'astro' } }],\n  singleQuote: true,\n  semi: true,\n};`,
          '.prettierignore': `node_modules/\ndist/\n.astro/`,
          'commitlint.config.cjs': `module.exports = { extends: ['@commitlint/config-conventional'] };`,
          'lefthook.yml': `commit-msg:\n  commands:\n    commitlint:\n      run: npx commitlint --edit {1}\npre-commit:\n  commands:\n    format:check:\n      run: npm run format:check`,
          'release.config.js': `module.exports = { branches: ['main'], plugins: ['@semantic-release/commit-analyzer', '@semantic-release/release-notes-generator'] };`,
        };

        for (const [fileName, content] of Object.entries(configFiles)) {
          const filePath = path.join(projectRoot, fileName);
          if (!fs.existsSync(filePath) || forceOverwrite) {
            fs.writeFileSync(filePath, content, 'utf8');
          }
        }

        // 2. INYECCIÓN DE SCRIPTS EN PACKAGE.JSON
        const pkgPath = path.join(projectRoot, 'package.json');
        if (fs.existsSync(pkgPath)) {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
          pkg.scripts = pkg.scripts || {};
          const scripts = {
            format: 'prettier --write .',
            'format:check': 'prettier --check .',
            commitlint: 'commitlint --edit',
          };
          Object.entries(scripts).forEach(([name, cmd]) => {
            if (!pkg.scripts[name] || forceOverwrite) pkg.scripts[name] = cmd;
          });
          fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');
        }

        // 3. CONFIGURACIÓN DE VSCODE (Con Tipado Corregido)
        const vscodeDir = path.join(projectRoot, '.vscode');
        const extPath = path.join(vscodeDir, 'extensions.json');
        const recommendations = [
          'astro-build.astro-vscode',
          'esbenp.prettier-vscode',
          'dbaeumer.vscode-eslint',
          'joshbolduc.commitlint',
          'vivaxy.vscode-conventional-commits',
          'github.vscode-github-actions',
          'editorconfig.editorconfig',
        ];

        try {
          if (!fs.existsSync(vscodeDir)) fs.mkdirSync(vscodeDir);

          // Asignamos explícitamente el tipo VSCodeExtensions
          let extConfig: VSCodeExtensions = { recommendations: [] };

          if (fs.existsSync(extPath)) {
            const fileContent = fs.readFileSync(extPath, 'utf8');
            const parsed = JSON.parse(fileContent);
            extConfig.recommendations = parsed.recommendations || [];
          }

          let added = false;
          recommendations.forEach((ext) => {
            if (!extConfig.recommendations.includes(ext)) {
              extConfig.recommendations.push(ext);
              added = true;
            }
          });

          if (added) {
            fs.writeFileSync(extPath, JSON.stringify(extConfig, null, 2), 'utf8');
            logger.info('✅ Configuración de VSCode y scripts actualizada');
          }
        } catch (e) {
          logger.error('❌ Error configurando .vscode');
        }
      },
    },
  };
}
