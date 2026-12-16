import { nanoid } from "nanoid";
import { Pool } from "pg";
import bcrypt from 'bcrypt';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';
import AuthenticationError from "../exceptions/AuthenticationError.js";

export default class UserService {
  constructor() {
    this._pool = new Pool();
  }

  async addUsers(users) {
    const client = await this._pool.connect();

    try {
      await client.query('BEGIN');

      const results = [];

      for (const user of users) {
        const { fullname, email, password, role } = user;

        const existingUser = await client.query(
          'SELECT id FROM users WHERE email = $1',
          [email]
        );

        if (existingUser.rowCount > 0) {
          throw new InvariantError(`Email ${email} sudah digunakan`);
        }

        // Generate ID based on role
        const id = `${role}-${nanoid(10)}`;

        const createdAt = new Date().toISOString();
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = {
          text: `
          INSERT INTO users (id, fullname, email, password, role, created_at)
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING id, email`,
          values: [id, fullname, email, hashedPassword, role, createdAt],
        };

        const result = await client.query(query);

        results.push(result.rows[0]);
      }

      await client.query('COMMIT');

      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getDemoAccount() {
    const result = await this._pool.query('SELECT id, email FROM users');

    return result.rows;
  }
  
  async getLoggedUsers(id) {
    const result = await this._pool.query('SELECT * FROM users WHERE id = $1', [id]);

    return result.rows[0] ?? (() => { throw new NotFoundError('Pengguna tidak ditemukan') })();
  }


  async verifyUserCredential({ email, password }) {
    if (!email || !password) {
      throw new AuthenticationError('Email dan password wajib diisi');
    }

    const result = await this._pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rowCount === 0) {
      throw new AuthenticationError('Email belum terdaftar atau salah');
    }

    const { id, password: hashedPassword } = result.rows[0];

    const match = await bcrypt.compare(password, hashedPassword);

    if (!match) {
      throw new AuthenticationError('Password salah');
    }

    return result.rows[0];
  }

  async verifyCredentialRole(idUserLogin) {
    const query = {
      text: 'select id, role from users where id = $1',
      values: [idUserLogin]
    };

    const result = await this._pool.query(query);

    if (!result.rowCount) {
      throw new NotFoundError('Id tidak ditemukan');
    }

    const isRole = result.rows[0].role;

    if (isRole !== 'admin') {
      throw new AuthenticationError('Role tidak sesuai, mohon dicheck kembali');
    }
  }
}