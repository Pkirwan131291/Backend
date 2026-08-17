# Halcyon Eco Backend

This repository contains the backend API for the Halcyon Eco platform, a comprehensive environmental management system. The backend is built with Node.js, Express, and uses AWS Cognito for authentication and PostgreSQL (via Sequelize) for data storage.

## Table of Contents

- [Project Overview](#project-overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Authentication](#authentication)
- [User Roles and Permissions](#user-roles-and-permissions)
- [API Endpoints](#api-endpoints)
- [File Upload](#file-upload)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Development](#development)

## Project Overview

The Halcyon Eco backend provides a RESTful API for the Halcyon Eco platform, which helps organizations manage environmental data, track progress, and ensure compliance with environmental regulations. The system supports multiple organizations, locations, and user roles with different permission levels.

## Technology Stack

- **Node.js**: JavaScript runtime
- **Express**: Web framework for Node.js
- **AWS Cognito**: User authentication and management
- **Sequelize**: ORM for PostgreSQL
- **PostgreSQL**: Relational database
- **AWS S3**: File storage for uploads
- **JWT**: Token-based authentication
- **Multer**: File upload handling

## Project Structure

The project follows a modular structure with clear separation of concerns:

```
src/
├── assets/           # Static assets
├── config/           # Configuration files
├── controllers/      # Request handlers
├── crons/            # Scheduled tasks
├── models/           # Database models
├── routers/          # API routes
├── services/         # Business logic
├── utilities/        # Helper functions
└── index.js          # Application entry point
```

### Key Components

- **Controllers**: Handle HTTP requests and responses
- **Models**: Define database schema and relationships
- **Services**: Implement business logic and database operations
- **Routers**: Define API endpoints and route requests to controllers
- **Utilities**: Provide helper functions for common tasks

## Authentication

The application uses AWS Cognito for user authentication and management. The authentication flow includes:

1. **User Registration**: Users sign up with email and password
2. **Email Verification**: Users verify their email address with a 6 digit code. 
3. **Login**: Users authenticate with email and password
4. **Token-based Authentication**: JWT tokens are used for API access
5. **Token Refresh**: Refresh tokens are used to obtain new access tokens

Authentication middleware (`checkToken`) verifies the JWT token for protected routes and attaches user information to the request object.

## User Roles and Permissions

The system supports multiple user roles with different permission levels:

### Role Hierarchy

1. **Super Admin (role_id: 3 & organization 1)**
   - Has access to all organizations and locations
   - Can manage all users, organizations, and locations
   - Can view all data and analytics
   - Can create new organizations and locations.
   - Has full system access

2. **Super Admin (role_id: 3)**
   - Has access to one organization and all locations within that organization
   - Can manage users in one organization, and locations within that organization
   - Can view all data and analytics within that organization.
   - Can create new locations within that Organization.

3. **Admin (role_id: 1)**
   - Has access to their organization and assigned locations
   - Can manage users within their organization
   - Can view data and analytics for their organization
   - Can manage courses and quizzes

4. **Employee (role_id: 2)**
   - Has access to assigned locations
   - Can view and complete courses and quizzes
   - Can view their own certificates
   - Limited access to organization data

### Special Permissions

- Super Admins from organization ID 1 have a special flag `canSeeEverything: true` which grants them access to all data across all organizations.
- Role-based access control is implemented throughout the application to ensure users can only access data they are authorized to see.

## API Endpoints

The API is organized into several modules:

### User Management

- `POST /user/signUp`: Register a new user
- `POST /user/login`: Authenticate a user
- `POST /user/refresh`: Refresh authentication tokens
- `POST /user/verified`: Confirm user registration
- `POST /user/resendCode`: Resend verification code
- `POST /user/forgotPassword`: Initiate password reset
- `POST /user/resetPassword`: Complete password reset
- `GET /user/allUsers`: Get all users (Super Admin only)
- `GET /user/getOne/:userId`: Get user by ID
- `GET /user/getUserByEmail/:email`: Get user by email (with role-based access control)
- `GET /user/getCurrentUser`: Get current user information
- `PATCH /user/updateUser`: Update user information
- `PUT /user/updateUserById/:id`: Update user by ID (with role-based access control)
- `DELETE /user/deleteUser/:id`: Delete a user
- `DELETE /user/deleteUserInLocation/:userId/:locationId`: Remove user from location

### Organization Management

- `POST /organization/create`: Create a new organization
- `GET /organization/byId/:organizationId`: Get organization by ID
- `GET /organization/:organizationId/employees/`: Get employees in organization
- `PUT /organization/update/:id`: Update organization
- `GET /organization/all`: Get all organizations
- `GET /organization/get-analytics/:organizationId`: Get organization analytics

### Location Management

- `GET /location/getAll`: Get all locations
- `GET /location/getById/:locationId`: Get location by ID
- `POST /location/create`: Create a new location
- `PUT /location/update/:id`: Update location
- `DELETE /location/delete/:id`: Delete location

### Courses and Quizzes

- `POST /courses/sendReminder`: Send course reminder
- `GET /quiz/getAll`: Get all quizzes
- `POST /quiz/create`: Create a new quiz
- `GET /quiz/getById/:quizId`: Get quiz by ID
- `PATCH /quiz/update/:quizId`: Update quiz

### Certificates

- `POST /certificate/getByUserIdCourse/:courseId`: Get certificate by course ID

### Devices

- `GET /device/organizationDevices`: Get organization devices
- `PUT /device/update/:id`: Update device
- `POST /device/create`: Create a new device
- `GET /device/getById/:coursesProgressId`: Get device by ID
- `GET /device/getAll`: Get all devices
- `GET /device/dashboard/location/:id`: Get dashboard location devices
- `GET /device/dashboard/organization/:organizationId`: Get dashboard data
- `GET /device/dashboard/organization/`: Get all organization data
- `GET /device/get-analytics/:deviceId/:organizationId`: Get analytics by device

### Invitations

- `POST /invites/create`: Create a new invitation
- `POST /invites/sendReminder`: Send reminder for an invitation
- `POST /invites/invitesByLocation/`: Get invites by location
- `GET /invites/getAllWithAccessControl`: Get all invites with role-based access control
- `DELETE /invites/deleteByInviteId/:invite_id`: Delete invitation by ID

## File Upload

The application supports file uploads to AWS S3 using Multer:

- Maximum file size: 50MB
- Supported file types: JPEG, JPG, PNG, GIF, WEBP, PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, CSV, TXT, ZIP, RAR
- Files are stored in the configured S3 bucket with public read access

## Environment Variables

The application requires the following environment variables:

```
# AWS Cognito
COGNITO_REGION=<aws-region>
COGNITO_USER_POOL_ID=<user-pool-id>
COGNITO_CLIENT_ID=<client-id>

# AWS S3
accessKeyID=<access-key-id>
secretAccessKey=<secret-access-key>
bucketName=<bucket-name>

# Database
DB_HOST=<database-host>
DB_USER=<database-user>
DB_PASS=<database-password>
DB_NAME=<database-name>
DB_PORT=<database-port>

# Server
PORT=<port-number>
NODE_ENV=<environment>
```

## Deployment

The application is deployed on AWS Elastic Beanstalk. The deployment process includes:

1. Building the application
2. Creating a deployment package
3. Uploading the package to Elastic Beanstalk
4. Configuring environment variables
5. Starting the application

## Development

To set up the development environment:

1. Clone the repository
2. Install dependencies: `npm install` or `yarn install`
3. Set up environment variables
4. Start the development server: `npm start` or `yarn start`

### Error Handling

The application includes comprehensive error handling:

- Request validation
- Database error handling
- Authentication error handling
- File upload error handling
- General error handling middleware

### Logging

The application logs important events and errors to help with debugging and monitoring.

## License

ISC 