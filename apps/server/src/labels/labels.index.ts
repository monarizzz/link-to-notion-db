import { createRouter } from "../factory";
import { createLabel, deleteLabel, listLabels } from "./labels.handlers";
import {
  createLabelRoute,
  deleteLabelRoute,
  listLabelsRoute,
} from "./labels.routes";

const app = createRouter()
  .openapi(listLabelsRoute, listLabels)
  .openapi(createLabelRoute, createLabel)
  .openapi(deleteLabelRoute, deleteLabel);

export default app;
