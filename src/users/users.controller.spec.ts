import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

const usersService = {
  findAll: vi.fn(),
  findOne: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
};

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('returns all users', async () => {
    usersService.findAll.mockResolvedValue([]);
    await expect(controller.findAll()).resolves.toEqual([]);
  });

  it('delegates creation', async () => {
    const user = { npi: 1, nom: 'DOE', prenom: 'John', numeroPiece: 10 };
    usersService.createUser.mockResolvedValue(user);
    await expect(controller.createUser(user)).resolves.toEqual(user);
  });

  it('delegates deletion', async () => {
    usersService.deleteUser.mockResolvedValue(undefined);
    await expect(controller.deleteUser(1)).resolves.toBeUndefined();
    expect(usersService.deleteUser).toHaveBeenCalledWith(1);
  });
});
