import  {Schema, model, models} from "mongoose";

const MCASchema = new Schema({
    cin: {type: String, required: true},
    registrationNumber: {type: String, required: false},
    rocName: {type: String, required: true},
    email: {type: String, required: true},
    address: {type: String, required: true},
    date: {type: Date, required: true},
    companyName: {type: String, required: true},
}, {timestamps: true})

const McaModel = models.Mca || model("Mca", MCASchema);

export default McaModel