# Halcyon Eco Backend Development Guidelines

## Commands
- Start server: `npm start`
- Start dev server: `npm run dev` (with nodemon)
- Run specific test: `npx mocha path/to/test.js`
- Run all tests: `npm test`
- Lint: `npx eslint .`

## Code Style
- **Modules**: Use CommonJS (require/exports)
- **Files**: camelCase naming (userController.js)
- **Functions**: camelCase (getUser, updateProfile)
- **Classes/Models**: PascalCase (User, DeviceLocation)
- **Variables**: camelCase, descriptive names
- **Constants**: UPPER_SNAKE_CASE for global constants

## Project Structure
- `/src/controllers/`: HTTP request handlers
- `/src/models/`: Sequelize models
- `/src/services/`: Business logic
- `/src/routers/`: API routes
- `/src/utilities/`: Helper functions

## Error Handling
- Use utility functions in `/src/utilities/response.js`
- Wrap async operations in try/catch blocks
- Return consistent error responses with status code
- Log errors with appropriate detail

## API Response Format
- Success: `{success: true, message: "...", data: {...}}`
- Error: `{success: false, message: "...", error: {...}}`