import type { AstroIntegration } from 'astro';
import fs from 'node:fs';
import path from 'node:path';

export interface AstroPlugOptions {
  enabled?: boolean;
  forceOverwrite?: boolean;
}

interface VSCodeExtensions {
  recommendations: string[];
}

function astroPlug(options: AstroPlugOptions = {}): AstroIntegration {
  const { enabled = true, forceOverwrite = false } = options;

  return {
    name: 'astro-plug',
    hooks: {
      'astro:config:setup': async ({ logger }) => {
        logger.info('🚀 Astro-Plug activado. Verificando entorno...');

        if (!enabled) return;

        const projectRoot = process.cwd();

        // 1. CREACIÓN DE DOTFILES
        const configFiles = {
          '.prettierrc.mjs': `/** @type {import("prettier").Config} */\nexport default {\n  plugins: ['prettier-plugin-astro'],\n  overrides: [{ files: '*.astro', options: { parser: 'astro' } }],\n  singleQuote: true,\n  semi: true,\n  tabWidth: 2,\n};`,
          '.prettierignore': `node_modules/\ndist/\n.astro/\nbuild/`,
          'commitlint.config.cjs': `module.exports = { extends: ['@commitlint/config-conventional'] };`,
          'lefthook.yml': `commit-msg:\n  commands:\n    commitlint:\n      run: npx commitlint --edit {1}\n\npre-commit:\n  commands:\n    format:check:\n      run: npx prettier --check "**/*.{js,ts,md,astro,json}" --ignore-path .prettierignore`,
          'release.config.js': `module.exports = { branches: ['main'], plugins: ['@semantic-release/commit-analyzer', '@semantic-release/release-notes-generator'] };`,
        };

        for (const [fileName, content] of Object.entries(configFiles)) {
          const filePath = path.join(projectRoot, fileName);
          if (!fs.existsSync(filePath) || forceOverwrite) {
            try {
              fs.writeFileSync(filePath, content, 'utf8');
              logger.info(`✅ Archivo creado: ${fileName}`);
            } catch (err) {
              logger.error(`❌ Error al crear ${fileName}`);
            }
          }
        }

        // 2. INYECCIÓN DE SCRIPTS Y DEPENDENCIAS EN PACKAGE.JSON
        const pkgPath = path.join(projectRoot, 'package.json');
        if (fs.existsSync(pkgPath)) {
          try {
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
            pkg.scripts = pkg.scripts || {};
            pkg.devDependencies = pkg.devDependencies || {};

            const scripts = {
              format: 'prettier --write "**/*.{js,ts,md,astro,json}"',
              'format:check': 'prettier --check "**/*.{js,ts,md,astro,json}"',
              commitlint: 'commitlint --edit',
            };

            const requiredDevDeps = {
              prettier: '^3.0.0',
              'prettier-plugin-astro': '^0.14.0',
              lefthook: '^1.0.0',
              '@commitlint/cli': '^19.0.0',
              '@commitlint/config-conventional': '^19.0.0',
            };

            let scriptsChanged = false;
            let depsChanged = false;

            // Verificar Scripts
            Object.entries(scripts).forEach(([name, cmd]) => {
              if (pkg.scripts[name] !== cmd) {
                if (!pkg.scripts[name] || forceOverwrite) {
                  pkg.scripts[name] = cmd;
                  scriptsChanged = true;
                }
              }
            });

            // Verificar Dependencias
            Object.entries(requiredDevDeps).forEach(([dep, ver]) => {
              if (!pkg.devDependencies[dep]) {
                pkg.devDependencies[dep] = ver;
                depsChanged = true;
              }
            });

            if (scriptsChanged || depsChanged) {
              fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

              if (scriptsChanged) logger.info('✅ Scripts actualizados en package.json');
              if (depsChanged) {
                logger.info('✅ Nuevas dependencias añadidas al package.json');
                logger.warn('⚠️ Ejecuta "pnpm install" para instalarlas.');
              }
            } else {
              logger.info('ℹ️ package.json ya está actualizado.');
            }
          } catch (err) {
            logger.error('❌ Error al procesar package.json');
          }
        }

        // 3. CONFIGURACIÓN DE VSCODE
        const vscodeDir = path.join(projectRoot, '.vscode');
        const extPath = path.join(vscodeDir, 'extensions.json');
        const recommendations = [
          'astro-build.astro-vscode',
          'esbenp.prettier-vscode',
          'dbaeumer.vscode-eslint',
        ];

        try {
          if (!fs.existsSync(vscodeDir)) fs.mkdirSync(vscodeDir);

          let extConfig: VSCodeExtensions = { recommendations: [] };
          if (fs.existsSync(extPath)) {
            const content = fs.readFileSync(extPath, 'utf8');
            const parsed = JSON.parse(content);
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
            logger.info('✅ Recomendaciones de VSCode actualizadas');
          }
        } catch (e) {
          logger.error('❌ Error configurando .vscode');
        }
      },
    },
  };
}

export default astroPlug;
