const ts = require('typescript');

/**
 * Jest runs CommonJS, and Node 22 lets it load no ES modules. Turns a package that comes only as those into CommonJS;
 * `transformIgnorePatterns` names such packages. Node itself needs none of this. Can go with Node 24.9.
 */
module.exports = {
  process: (source, fileName) => ({
    code: ts.transpileModule(source, {
      fileName,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        allowJs: true,
      },
    }).outputText,
  }),
};
