# Run and install project

Import the postgres_init.sql file into your database.

Setup a **.env** file with the following variables set:

```
DB_USERNAME=<your_username>
DB_PASSWORD=<your_password>
DB_NAME=<your_database_name>
DB_HOST=<your_database_host>
UNSPLASH_KEY=<your unsplash_auth_key>
```

After downloading the project run the commands in the project directory:

```
npm i
nodemon index.js
```

In your browser go to **http://localhost:3000**.
