import express from "express";
import pg from "pg";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const EXPRESSJS_PORT = 3000;
const DB_PORT = 5432;

const app = express();

const db = new pg.Client({
  user: process.env.DB_USERNAME,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: DB_PORT,
});

db.connect();

app.use(express.urlencoded({ extended: true }));

const convertToFormat = (data) => {
  return data.rows.map((result) => {
    return {
      gameTitle: result.title,
      gameDesc: result.description,
      imageUrl: result.image,
      gameRating: result.rating.toString(),
      author: result.name || "admin",
      postDate: new Date(result.date).toUTCString(),
      id: result.id,
    };
  });
};

const getGames = async () => {
  let result = [];

  try {
    result = await db.query(
      "SELECT g.id, g.title, g.description, g.date, g.image, g.rating, u.name \
      FROM games AS g JOIN users AS u ON g.user_id = u.id"
    );
  } catch (error) {
    console.error(error.message);
  }

  if (result.rows.length === 0) {
    return [];
  }

  return convertToFormat(result);
};

let games = await getGames();

app.get("/", async (req, res) => {
  res.render("index.ejs", { data: games });
});

app.post("/add", async (req, res) => {
  const data = req.body;
  const currentDate = new Date().toISOString();
  const params = {
    params: {
      query: data.gameTitle,
    },
  };
  let result = [];

  try {
    const un_response = await axios.get(
      `https://api.unsplash.com/search/photos?client_id=${process.env.UNSPLASH_KEY}&page=1&per_page=1`,
      params
    );
    data.imageUrl = un_response.data.results[0].urls.small || "";

    result = await db.query(
      "INSERT INTO games (title, date, user_id, description, image, rating) \
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, title, date, user_id, description, image, rating",
      [
        data.gameTitle,
        currentDate,
        1,
        data.gameDesc,
        data.imageUrl,
        data.gameRating,
      ]
    );
  } catch (error) {
    console.error(error.message);
  }

  games = games.concat(convertToFormat(result));

  res.redirect("/");
});

app.post("/edit", async (req, res) => {
  const index = req.query.index;
  const data = req.body;
  const currentDate = new Date().toISOString();
  let result = [];

  try {
    result = await db.query(
      "UPDATE games SET title = $1, date = $2, description = $3, image = $4, rating = $5 WHERE id = $6 \
      RETURNING id, title, date, user_id, description, image, rating",
      [
        data.gameTitle,
        currentDate,
        data.gameDesc,
        data.imageUrl,
        data.gameRating,
        games[index].id,
      ]
    );
  } catch (error) {
    console.error(error.message);
  }

  const formattedRes = convertToFormat(result)[0];
  games[index] = formattedRes;

  res.redirect("/");
});

app.get("/delete", async (req, res) => {
  const indexToDelete = req.query.index;
  const entryToDelete = games[indexToDelete];
  try {
    await db.query("DELETE FROM games WHERE id=$1", [entryToDelete.id]);
  } catch (error) {
    console.error(error.message);
  }

  games.splice(indexToDelete, 1);

  res.redirect("/");
});

app.get("/sort", async (req, res) => {
  const option = req.query.by;
  if (option === "rating") {
    games.sort((a, b) => {
      return parseInt(b.gameRating) - parseInt(a.gameRating);
    });
  } else if (option === "recency") {
    games.sort((a, b) => {
      return new Date(b.postDate) - new Date(a.postDate);
    });
  }

  res.redirect("/");
});

app.listen(EXPRESSJS_PORT, () => {
  console.info(`Server running on http://localhost:${EXPRESSJS_PORT}`);
});
