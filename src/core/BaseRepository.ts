import { Model, FilterQuery, UpdateQuery, QueryOptions, HydratedDocument } from "mongoose";

/** A persisted, hydrated instance of model interface `T` (has `.save()`, `.toJSON()` …). */
export type Doc<T> = HydratedDocument<T>;

/**
 * Generic data-access layer over a Mongoose model.
 *
 * Every concern that is identical for all collections (CRUD, pagination,
 * counting, existence checks) lives here exactly once. Domain repositories
 * extend this and only add the queries that are genuinely special.
 */
export class BaseRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  create(data: Partial<T>): Promise<Doc<T>> {
    return this.model.create(data) as unknown as Promise<Doc<T>>;
  }

  insertMany(data: Partial<T>[]): Promise<Doc<T>[]> {
    return this.model.insertMany(data) as unknown as Promise<Doc<T>[]>;
  }

  findById(id: string, filter: FilterQuery<T> = {}): Promise<Doc<T> | null> {
    return this.model.findOne({ _id: id, ...filter }).exec() as Promise<Doc<T> | null>;
  }

  findOne(filter: FilterQuery<T>): Promise<Doc<T> | null> {
    return this.model.findOne(filter).exec() as Promise<Doc<T> | null>;
  }

  find(filter: FilterQuery<T> = {}, options: QueryOptions = {}): Promise<Doc<T>[]> {
    return this.model.find(filter, null, options).exec() as Promise<Doc<T>[]>;
  }

  count(filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(filter).exec();
  }

  exists(filter: FilterQuery<T>): Promise<boolean> {
    return this.model.exists(filter).then((r) => !!r);
  }

  /** Paginated query returning items + total in a single round-trip pair. */
  async paginate(
    filter: FilterQuery<T>,
    opts: { skip: number; limit: number; sort: Record<string, 1 | -1> }
  ): Promise<{ items: Doc<T>[]; total: number }> {
    const [items, total] = await Promise.all([
      this.model.find(filter).sort(opts.sort).skip(opts.skip).limit(opts.limit).exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return { items: items as Doc<T>[], total };
  }

  updateById(id: string, update: UpdateQuery<T>, filter: FilterQuery<T> = {}): Promise<Doc<T> | null> {
    return this.model
      .findOneAndUpdate({ _id: id, ...filter }, update, { new: true, runValidators: true })
      .exec() as Promise<Doc<T> | null>;
  }

  deleteById(id: string, filter: FilterQuery<T> = {}): Promise<Doc<T> | null> {
    return this.model.findOneAndDelete({ _id: id, ...filter }).exec() as Promise<Doc<T> | null>;
  }

  /** Direct access to the underlying model for special-case queries. */
  get raw(): Model<T> {
    return this.model;
  }
}
