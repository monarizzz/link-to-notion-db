import { createRouter } from "../factory";
import {
  deleteActiveWork,
  finishActiveWork,
  listActiveWorks,
  startActiveWork,
} from "./activeWork.handlers";
import {
  deleteActiveWorkRoute,
  finishActiveWorkRoute,
  listActiveWorksRoute,
  startActiveWorkRoute,
} from "./activeWork.routes";

const app = createRouter()
  .openapi(listActiveWorksRoute, listActiveWorks)
  .openapi(startActiveWorkRoute, startActiveWork)
  .openapi(deleteActiveWorkRoute, deleteActiveWork)
  .openapi(finishActiveWorkRoute, finishActiveWork);

export default app;
