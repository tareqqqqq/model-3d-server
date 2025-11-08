const express = require('express')
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId} = require('mongodb');
const admin = require("firebase-admin");

const serviceAccount = require("./firebase-key.json");
const app = express()
const port = 3000



admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// middleware 
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!')
})
// model_db:GrzOJUmiYCaINBaP



const uri =`mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.e80xsto.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const verifyToken = async (req, res, next) => {
    const authorization = req.headers.authorization;
  
    if (!authorization) {
      return res.status(401).send({
        message: "unauthorized access. Token not found!",
      });
    }
  
    const token = authorization.split(" ")[1];
    try {
      await admin.auth().verifyIdToken(token);
  
      next();
    } catch (error) {
      res.status(401).send({
        message: "unauthorized access.",
      });
    }
  };

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();


    const db = client.db("model_db");
    const modelCollection = db.collection("models");
    // const downloads=db.collection("downloads")
  

   

    app.get("/models",async(req,res)=>{
        const result= await modelCollection.find().toArray()
        res.send(result)
    })

    app.get("/latest-models", async(req,res)=>{
        const result= await modelCollection.find().sort({created_at: "desc" }).limit(6).toArray()
        res.send(result)
    })

    app.get("/models/:id", verifyToken, async (req, res) => {
      const { id } = req.params;
      const objectId = new ObjectId(id);

      const result = await modelCollection.findOne({ _id: objectId });

      res.send({
        success: true,
        result,
      });
    });

    app.put("/update-models/:id",verifyToken,async(req, res) => {
        const { id } = req.params;
        const data = req.body;
        // console.log(id)
        // console.log(data)
        const objectId = new ObjectId(id);
        const filter = { _id: objectId };
        const update = {
          $set: data,
        };
  
        const result = await modelCollection.updateOne(filter, update);
  
        res.send({
          success: true,
          result,
        });
      });

      // post 
    app.post("/post-models",verifyToken,async (req, res) => {
      const data = req.body;
      // console.log(data)
      const result = await modelCollection.insertOne(data);
      res.send({
        success: true,
        result,
      });
    }); 

    // my modal 
     app.get("/my-models", verifyToken, async(req, res) => {
      const email = req.query.email
      const result = await modelCollection.find({created_by: email}).toArray()
      res.send(result)
    })



    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
