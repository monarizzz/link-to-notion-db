import { createRouter } from "../factory";
import {
  createWorkRecord,
  deleteWorkRecord,
  listWorkRecords,
  updateWorkRecord,
} from "./workRecords.handlers";
import {
  createWorkRecordRoute,
  deleteWorkRecordRoute,
  listWorkRecordsRoute,
  updateWorkRecordRoute,
} from "./workRecords.routes";

const app = createRouter()
  .openapi(listWorkRecordsRoute, listWorkRecords)
  .openapi(createWorkRecordRoute, createWorkRecord)
  .openapi(updateWorkRecordRoute, updateWorkRecord)
  .openapi(deleteWorkRecordRoute, deleteWorkRecord);

export default app;
