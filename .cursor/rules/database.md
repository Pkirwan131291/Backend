# Database Models for Cursor Context

## User
- id: string (primary key)
- first_name: string (length: 1-50)
- last_name: string (length: 1-50)
- email: string (unique, email validation)
- role_id: integer (foreign key to Roles)
- organization_id: integer (foreign key to Organization)
- last_login_at: datetime (nullable)
- current_login_at: datetime (nullable)
- loginCount: integer (default: 0)
- active: boolean (default: false)
- isDeleted: boolean (default: false)
- fcmtoken: string (default: "")
- code: integer (length: 5-50)
- picture: string (nullable)

## Organization
- id: integer (primary key, auto-increment)
- name: string (length: 3-50)
- account_number: integer (nullable)
- post_code: integer (nullable)
- billing_contact_name: string (nullable)
- address1: string (nullable)
- address2: string (nullable)
- billing_city: string (nullable)
- billing_country: string (nullable)
- billing_country_code: string (nullable)
- billing_post_code: string (nullable)
- currency: string (nullable)
- is_Root: boolean (default: true)
- parent_organization_id: integer (foreign key to Organization)

## Location
- id: integer (primary key, auto-increment)
- name: string (length: 3-50)
- address1: string (nullable)
- address2: string (nullable)
- address_3: string (nullable)
- country: string (nullable)
- city: string (nullable)
- post_Code: string (nullable)
- organization_id: integer (foreign key to Organization)
- lat: double (nullable)
- long: double (nullable)
- local_currency: string (nullable)
- oil_Cost_liter: double
- oil_Cost_hour: double
- liters_cost_hour: double
- contact_name: string
- contact_email: string
- contact_phone: string

## Device
- id: string (primary key)
- name: string (length: 3-50)
- location_id: integer (foreign key to Location)
- total_used_hours: integer (default: 0)
- litres_per_hour: integer (default: 0)
- schedule: string (default: "5,5,5,5,5,5,5")

## UsageRecord
- device_id: string (primary key, foreign key to Device)
- recorded_at: datetime (primary key)
- start_sess: datetime
- tot_relay: integer
- relay_on: boolean

## Role
- name: string (length: 3-50)
- description: string (length: 3-50)

## Course
- name: string (length: 3-50, alphanumeric)
- description: string (nullable)
- cover_photo: string (nullable)

## CourseProgress
- course_id: integer (foreign key to Course)
- organization_id: integer (foreign key to Organization)
- user_id: string (foreign key to User)
- progress: integer (default: 0)
- is_complete: boolean (default: false)

## Quiz
- course_id: integer (foreign key to Course)
- completed_at: datetime (nullable)
- organization_id: integer (foreign key to Organization)
- user_id: string (foreign key to User)
- score: integer (default: 0)
- passed: boolean (default: false)

## Certificate
- course_id: UUID (foreign key to Course)
- completed_at: datetime (nullable)
- organization_id: integer (foreign key to Organization)
- user_id: UUID (foreign key to User)
- quiz_id: integer (foreign key to Quiz)
- score: integer (default: 0)
- passed: boolean (default: false)

## Invite
- invite_code: integer
- role_id: integer (foreign key to Role)
- organization_id: integer (foreign key to Organization)
- email: string (email validation)

## UserLocation
- location_id: integer (foreign key to Location)
- user_id: UUID (foreign key to User)

## InviteUsersLocations
- invite_id: integer (foreign key to Invite)
- location_id: integer (foreign key to Location)

## Relationships
- User belongs to Organization
- User belongs to Role
- User has many CourseProgress
- User has many Certificate
- User has many Quiz
- Organization belongs to Organization (parent)
- Organization has many User
- Location belongs to Organization
- Device belongs to Location
- Device has many UsageRecord
- UsageRecord belongs to Device
- Quiz belongs to Course
- Quiz belongs to User
- Quiz belongs to Organization
- CourseProgress belongs to Course
- CourseProgress belongs to Organization
- CourseProgress belongs to User
- Certificate belongs to Course
- Certificate belongs to Organization
- Certificate belongs to User
- Invite belongs to Role
- Invite belongs to Organization
- UserLocation belongs to User
- UserLocation belongs to Location 