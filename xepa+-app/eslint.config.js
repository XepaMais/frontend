import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    // Arquivos de configuração rodam no Node (ex.: process.env no vite.config.js)
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // Listas de rotas: exportam <Route> e páginas carregadas sob demanda (lazy), não componentes.
    files: ['src/aplicacao/rotas/**/*.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
