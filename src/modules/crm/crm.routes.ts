import { Router } from "express";
import { buildCrudRouter } from "../../core/crudRouter";
import { authorize } from "../../middleware/authorize.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  devoteeService,
  sevaService,
  bookingService,
  donationService,
  donationPurposeService,
  eventService,
  printerService,
} from "./crm.services";
import { findOrCreateDevotee, findOrCreateSchema } from "./devotee.controller";
import * as v from "./crm.validation";

/**
 * Single place that turns every tenant CRM resource into a full REST router via
 * the shared factory. Adding a new resource is ~3 lines: a model, a service and
 * an entry here.
 */
export function buildCrmRouter(): Router {
  const router = Router();

  const devotees = Router();
  // Phone-based lookup/registration used by the counter sale flow.
  devotees.post(
    "/find-or-create",
    authorize("devotees:create"),
    validate(findOrCreateSchema),
    findOrCreateDevotee
  );
  devotees.use(
    buildCrudRouter({
      service: devoteeService,
      module: "devotees",
      createSchema: v.devoteeCreateSchema,
      updateSchema: v.devoteeUpdateSchema,
    })
  );
  router.use("/devotees", devotees);

  router.use(
    "/sevas",
    buildCrudRouter({
      service: sevaService,
      module: "sevas",
      createSchema: v.sevaCreateSchema,
      updateSchema: v.sevaUpdateSchema,
    })
  );

  router.use(
    "/bookings",
    buildCrudRouter({
      service: bookingService,
      module: "bookings",
      createSchema: v.bookingCreateSchema,
      updateSchema: v.bookingUpdateSchema,
      labelField: "bookingNo",
    })
  );

  router.use(
    "/donations",
    buildCrudRouter({
      service: donationService,
      module: "donations",
      createSchema: v.donationCreateSchema,
      updateSchema: v.donationUpdateSchema,
      labelField: "receiptNo",
    })
  );

  router.use(
    "/donation-purposes",
    buildCrudRouter({
      service: donationPurposeService,
      module: "donationPurposes",
      createSchema: v.donationPurposeCreateSchema,
      updateSchema: v.donationPurposeUpdateSchema,
    })
  );

  router.use(
    "/events",
    buildCrudRouter({
      service: eventService,
      module: "events",
      createSchema: v.eventCreateSchema,
      updateSchema: v.eventUpdateSchema,
      labelField: "title",
    })
  );

  router.use(
    "/printers",
    buildCrudRouter({
      service: printerService,
      module: "printers",
      createSchema: v.printerCreateSchema,
      updateSchema: v.printerUpdateSchema,
    })
  );

  return router;
}
